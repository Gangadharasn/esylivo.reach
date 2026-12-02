"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { formatCredits, RESUME_DOWNLOAD_USD, toMicros } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { chargeResumeDownload, resumeVersion } from "@/lib/resume-download";
import { templateById } from "@/lib/resume-templates";

export async function saveTemplateAction(id: string) {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { resumeTemplate: templateById(id).id } });
  revalidatePath("/resume");
}

export type DownloadResult = { ok: true; url: string; charged: boolean } | { ok: false; error: string; needCredit?: boolean };

/**
 * Pays for a resume download (once per version) and returns the file's address. `postId` is a
 * job post, or "general" for the untailored resume.
 */
export async function downloadResumeAction(postId: string, template?: string): Promise<DownloadResult> {
  const user = await requireUser();
  const post = postId === "general" ? { content: "", jobTitle: "" } : await prisma.jobPost.findFirst({ where: { id: postId, userId: user.id } });
  if (!post) return { ok: false, error: "That job isn't available any more." };

  const tpl = templateById(template ?? user.resumeTemplate);
  const label = `${post.jobTitle || "General resume"} (${tpl.name})`;
  const result = await chargeResumeDownload(user.id, resumeVersion(user, post, tpl.id), label);
  if (result === "insufficient") {
    return {
      ok: false,
      needCredit: true,
      error: `A download costs ${formatCredits(toMicros(RESUME_DOWNLOAD_USD))}; your wallet has ${formatCredits(user.creditMicros)}.`,
    };
  }
  if (result === "charged") revalidatePath("/", "layout");
  return { ok: true, url: `/api/jobs/${postId}/resume?download=1&template=${encodeURIComponent(tpl.id)}`, charged: result === "charged" };
}
