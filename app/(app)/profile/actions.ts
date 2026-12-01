"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { importFromLinkedin, importFromPdf, mergeImported } from "@/lib/profile-import";
import { toProfile } from "@/lib/profile";
import { persistProfile } from "@/lib/profile-save";
import { prisma } from "@/lib/prisma";
import { templateById } from "@/lib/resume-templates";
import { fieldErrors, type ProfileInput } from "@/lib/validators";

export async function saveProfileAction(input: ProfileInput) {
  const user = await requireUser();
  const result = await persistProfile(user.id, input);
  if (!result.ok) return { errors: fieldErrors(result.error) };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function saveTemplateAction(id: string) {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { resumeTemplate: templateById(id).id } });
  revalidatePath("/resume");
}

export type ImportResult = { ok: true; summary: string } | { ok: false; error: string };

/** Fills the profile from an uploaded resume PDF (or LinkedIn's "Save to PDF" export). */
export async function importResumeAction(formData: FormData): Promise<ImportResult> {
  const user = await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, error: "Choose a PDF file first." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "That file is over 5 MB. Please upload a smaller PDF." };
  if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return { ok: false, error: "Please upload your resume as a PDF." };
  }
  const imported = await importFromPdf(new Uint8Array(await file.arrayBuffer()));
  if (!imported.ok) return imported;
  return save(user.id, toProfile(user), imported.data);
}

/** Fills the profile from a public LinkedIn profile URL. */
export async function importLinkedinAction(url: string): Promise<ImportResult> {
  const user = await requireUser();
  const imported = await importFromLinkedin(url);
  if (!imported.ok) return imported;
  return save(user.id, toProfile(user), imported.data);
}

/** "Fill in manually" / "Skip": don't show the welcome popup again. */
export async function finishOnboardingAction() {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { onboardedAt: new Date() } });
  revalidatePath("/", "layout");
}

async function save(userId: string, current: ReturnType<typeof toProfile>, data: Parameters<typeof mergeImported>[1]): Promise<ImportResult> {
  const merged = mergeImported(current, data);
  const result = await persistProfile(userId, merged);
  if (!result.ok) return { ok: false, error: "Some imported details didn't fit. Please fill in your profile manually." };
  revalidatePath("/", "layout");
  const bits = [
    merged.skills.length && `${merged.skills.length} skills`,
    merged.experience.filter((e) => e.role || e.company).length && `${merged.experience.filter((e) => e.role || e.company).length} jobs`,
    merged.education.filter((e) => e.degree || e.school).length && `${merged.education.filter((e) => e.degree || e.school).length} education`,
    merged.projects.length && `${merged.projects.length} projects`,
  ].filter(Boolean);
  return { ok: true, summary: bits.length ? `Imported ${bits.join(", ")}. Please check everything and add anything missing.` : "Imported. Please check your details." };
}
