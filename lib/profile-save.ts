import "server-only";

import { after } from "next/server";

import { prisma } from "@/lib/prisma";
import { autoSearchDue, claimSearch, rescorePosts, runSearch } from "@/lib/search";
import { canonicalSkill } from "@/lib/skills";
import { profileSchema, type ProfileInput } from "@/lib/validators";

/**
 * Validates and saves a profile (from the editor or an import), rescores jobs if the skills
 * changed, and starts the first job search when the profile becomes searchable.
 */
export async function persistProfile(userId: string, input: ProfileInput) {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error };
  const p = parsed.data;
  const before = await prisma.user.findUnique({ where: { id: userId }, select: { skills: true } });

  const skills = [...new Set(p.skills.filter(Boolean).map(canonicalSkill))];
  await prisma.user.update({
    where: { id: userId },
    data: {
      name: p.name,
      headline: p.headline,
      phone: p.phone,
      location: p.location,
      linkedin: p.linkedin,
      website: p.website,
      summary: p.summary,
      yearsExperience: p.yearsExperience,
      skills: skills.join(", "),
      certifications: p.certifications.filter(Boolean).join("\n"),
      currentCtc: p.currentCtc,
      expectedCtc: p.expectedCtc,
      noticePeriod: p.noticePeriod,
      experience: JSON.stringify(p.experience.filter((e) => e.role || e.company).map((e) => ({ ...e, bullets: e.bullets.filter(Boolean) }))),
      education: JSON.stringify(p.education.filter((e) => e.degree || e.school)),
      projects: JSON.stringify(p.projects.filter((pr) => pr.name)),
      onboardedAt: new Date(),
    },
  });
  const oldSkills = (before?.skills ?? "").split(",").map((s) => s.trim()).filter(Boolean).join(",");
  if (skills.join(",") !== oldSkills) await rescorePosts(userId, skills);

  // First profile save after sign-up: start the first job search right away.
  const updated = await prisma.user.findUnique({ where: { id: userId } });
  if (updated && !updated.lastSearchAt && autoSearchDue(updated) && (await claimSearch(userId))) after(() => runSearch(userId));
  return { ok: true as const };
}
