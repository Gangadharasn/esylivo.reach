"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { requireUser } from "@/lib/auth";
import { CAREER_STAGES } from "@/lib/career";
import { toProfile } from "@/lib/profile";
import { composeEmail, sendApplication, sentToday } from "@/lib/outreach";

// Applications sent side by side by "Send tailored resumes".
const BULK_PARALLEL = 3;
import { prisma } from "@/lib/prisma";
import { formatCredits } from "@/lib/pricing";
import { affordableResults, claimSearch, runSearch, searchAvailable, searchCostEstimate } from "@/lib/search";
import { parseSources } from "@/lib/sources";
import { fieldErrors, preferencesSchema } from "@/lib/validators";

export type PreferencesState =
  | {
      errors?: Record<string, string>;
      saved?: boolean;
      /** What happened to the search started on save: running now, or why it couldn't start. */
      search?: { started: true } | { started: false; reason: string };
    }
  | undefined;

function refresh() {
  revalidatePath("/jobs");
  revalidatePath("/dashboard");
  revalidatePath("/applications");
}

/** Starts a search in the background; the page shows progress and refreshes when it finishes. */
async function startSearch(userId: string) {
  if (!searchAvailable()) return { error: "Job search is temporarily unavailable. Please try again later." };
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !affordableResults(user)) {
    return {
      error: `Not enough credit for a search with these settings (up to ${formatCredits(searchCostEstimate(user ?? ({} as never)))}; you have ${formatCredits(user?.creditMicros ?? 0)}). Choose fewer sites or keywords, or add credit.`,
    };
  }
  if (!(await claimSearch(userId))) return { error: "A search is already running." };
  after(() => runSearch(userId));
  refresh();
  return { started: true };
}

/**
 * The "Student / Fresher / Experienced" popup: saves the choice so it isn't asked again.
 * Students and freshers also give their course, which becomes (or updates) their latest
 * education entry; searches use it when they haven't typed keywords.
 */
export async function setCareerStageAction(stage: string, availableFrom = "", course = "", keywords = "") {
  const user = await requireUser();
  if (!(CAREER_STAGES as readonly string[]).includes(stage)) return { error: "Choose one option." };
  const list = keywords.split(/[,\n]/).map((k) => k.trim().slice(0, 120)).filter(Boolean).slice(0, 5);
  // Freshers set keywords later in search settings if they want; keep any they already have.
  const fields = stageSearchFields(user, stage, course, stage === "FRESHER" && !list.length ? user.jobKeywords.split("\n").filter(Boolean) : list);
  if ("errors" in fields) return { error: Object.values(fields.errors)[0] };
  await prisma.user.update({
    where: { id: user.id },
    data: {
      careerStage: stage,
      careerStageSetAt: new Date(),
      availableFrom: stage === "STUDENT" ? availableFrom.trim().slice(0, 40) : user.availableFrom,
      ...fields.data,
    },
  });
  // Never searched yet: start now, from the course or profile, so jobs arrive without a settings form.
  // If it can't start (no keywords yet, no credit), the Jobs page explains what to add.
  if (!user.lastSearchAt) await startSearch(user.id).catch(() => null);
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function searchNowAction() {
  const user = await requireUser();
  return startSearch(user.id);
}

/**
 * What each stage must give us to search:
 * - Student: their course (keywords aren't asked; the course decides the search).
 * - Fresher: their course, plus keywords if they want.
 * - Experienced: at least one keyword (no course).
 * Returns field errors, or the education and keywords to save.
 */
function stageSearchFields(
  user: Parameters<typeof toProfile>[0],
  stage: string,
  course: string,
  keywords: string[],
): { errors: Record<string, string> } | { data: { education: string; jobKeywords: string } } {
  const errors: Record<string, string> = {};
  const degree = course.trim().slice(0, 150);
  const early = stage === "STUDENT" || stage === "FRESHER";
  if (early && !degree) errors.course = "Enter your course, like “B.Tech Computer Science”.";
  if (stage === "EXPERIENCED" && !keywords.length) errors.jobKeywords = "Add at least one job title or keyword, like “Backend Developer”.";
  if (Object.keys(errors).length) return { errors };
  let education = user.education;
  if (early) {
    const list = toProfile(user).education;
    education = JSON.stringify(list.length ? [{ ...list[0], degree }, ...list.slice(1)] : [{ degree, school: "", year: "", score: "" }]);
  }
  // Students search by course only, so keywords they can't see aren't kept.
  return { data: { education, jobKeywords: stage === "STUDENT" ? "" : keywords.join("\n") } };
}

export async function savePreferencesAction(_: PreferencesState, formData: FormData): Promise<PreferencesState> {
  const user = await requireUser();
  const parsed = preferencesSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const sources = parseSources(formData.getAll("jobSources").map(String).join(","));
  if (!sources.length) return { errors: { jobSources: "Choose at least one job site" } };
  const { jobKeywords, ...rest } = parsed.data;
  const fields = stageSearchFields(user, rest.careerStage, String(formData.get("course") ?? ""), jobKeywords);
  if ("errors" in fields) return { errors: fields.errors };
  await prisma.user.update({
    where: { id: user.id },
    data: { ...rest, ...fields.data, jobSources: sources.join(","), careerStageSetAt: user.careerStageSetAt ?? new Date() },
  });
  // Show the saved values everywhere, even if the search can't start (the form resets to them).
  refresh();
  revalidatePath("/settings");
  // Search straight away with the new preferences, and say if that didn't happen.
  const result = await startSearch(user.id);
  return { saved: true, search: "error" in result && result.error ? { started: false, reason: result.error } : { started: true } };
}

export async function sendAction(postId: string, input: { to?: string; subject?: string; body?: string } = {}) {
  const user = await requireUser();
  const post = await prisma.jobPost.findFirst({ where: { id: postId, userId: user.id } });
  if (!post) return { ok: false as const, error: "Post not found" };
  const result = await sendApplication(user, post, input);
  refresh();
  revalidatePath(`/jobs/${postId}`);
  return result;
}

/**
 * Records that the user applied on the job site itself (Naukri, Indeed, Foundit or LinkedIn).
 * Those sites have no apply API, so the app opens the listing and the user applies there.
 */
export async function markAppliedOnSiteAction(postId: string) {
  const user = await requireUser();
  const post = await prisma.jobPost.findFirst({ where: { id: postId, userId: user.id } });
  if (!post) return;
  await prisma.$transaction([
    prisma.application.create({
      data: { userId: user.id, postId: post.id, channel: post.source, subject: post.jobTitle, status: "SENT" },
    }),
    prisma.jobPost.update({ where: { id: post.id }, data: { status: "APPLIED" } }),
  ]);
  refresh();
  revalidatePath(`/jobs/${postId}`);
}

export async function bulkSendAction(ids: string[]) {
  const user = await requireUser();
  const posts = await prisma.jobPost.findMany({ where: { id: { in: ids.slice(0, 100) }, userId: user.id }, orderBy: { matchScore: "desc" } });
  // Only as many as today's limit allows, so parallel sends can't overshoot it.
  const room = Math.max(0, user.dailyLimit - (await sentToday(user.id)));
  let sent = 0;
  const errors: string[] = posts.length > room ? [`Daily limit of ${user.dailyLimit} emails: ${posts.length - room} not sent today.`] : [];
  // A few at a time: each one writes an email, builds a PDF and sends it, so one by one took minutes.
  // One email per recruiter: sends run side by side, so the 30-day repeat check can't catch these.
  const seen = new Set<string>();
  const queue = posts
    .filter((p) => {
      const to = (p.emails.split(",")[0] ?? "").trim().toLowerCase();
      if (to && seen.has(to)) return false;
      seen.add(to);
      return true;
    })
    .slice(0, room);
  for (let i = 0; i < queue.length; i += BULK_PARALLEL) {
    const batch = queue.slice(i, i + BULK_PARALLEL);
    const results = await Promise.all(batch.map((post) => sendApplication(user, post)));
    let fatal = false;
    results.forEach((result, j) => {
      if (result.ok) sent++;
      else {
        errors.push(`${batch[j].authorName || "Post"}: ${result.error}`);
        if (/Daily limit|Connect Gmail|Connect your email|login failed|Couldn't reach|reconnect/i.test(result.error)) fatal = true;
      }
    });
    if (fatal) break; // the mailbox itself has a problem: the rest would fail the same way
  }
  refresh();
  return { sent, errors };
}

export async function setStatusAction(ids: string[], status: "NEW" | "SKIPPED") {
  const user = await requireUser();
  await prisma.jobPost.updateMany({ where: { id: { in: ids }, userId: user.id }, data: { status } });
  refresh();
}

export async function deletePostsAction(ids: string[]) {
  const user = await requireUser();
  await prisma.jobPost.deleteMany({ where: { id: { in: ids }, userId: user.id } });
  refresh();
}

/** Writes the application email for one job from its description (AI when configured). */
export async function writeEmailAction(postId: string) {
  const user = await requireUser();
  const post = await prisma.jobPost.findFirst({ where: { id: postId, userId: user.id } });
  if (!post) return { error: "Job not found." };
  // Ignore a custom template here: the user asked for a fresh, job-specific email.
  const email = await composeEmail({ ...user, emailBody: "" }, post);
  return email.ai ? { subject: email.subject, body: email.body } : { error: "AI isn't set up, so the standard job-based email is shown." };
}

/** Bookmarks or un-bookmarks a job. */
export async function setSavedAction(id: string, saved: boolean) {
  const user = await requireUser();
  await prisma.jobPost.updateMany({ where: { id, userId: user.id }, data: { saved } });
  refresh();
  revalidatePath(`/jobs/${id}`);
}
