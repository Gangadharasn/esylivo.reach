import "server-only";

import { createHash } from "node:crypto";

import type { JobPost, User } from "@prisma/client";

import { RESUME_DOWNLOAD_USD, toMicros } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { toProfile } from "@/lib/profile";
import { templateById } from "@/lib/resume-templates";

// Paid resume downloads. Previews are free (and watermarked); a clean download costs
// RESUME_DOWNLOAD_USD of credit, once per *version*: the same profile, template and job give the
// same version, so re-downloading it is free, while any change makes a new one that costs again.

type PostLike = Pick<JobPost, "content" | "jobTitle">;

/** A short fingerprint of everything the resume is built from. */
export function resumeVersion(user: User, post: PostLike, template?: string) {
  const input = JSON.stringify({ profile: toProfile(user), template: templateById(template ?? user.resumeTemplate).id, job: [post.jobTitle, post.content] });
  return createHash("sha256").update(input).digest("hex").slice(0, 32);
}

const reference = (userId: string, version: string) => `resume:${userId}:${version}`;

/** True if the user already paid to download this exact version. */
export async function hasPaidFor(userId: string, version: string) {
  return Boolean(await prisma.creditTransaction.findUnique({ where: { reference: reference(userId, version) } }));
}

export type DownloadCharge = "charged" | "already-paid" | "insufficient";

/**
 * Takes the download price for a version, at most once and never below a zero balance. Atomic:
 * two clicks at once can't charge twice (the unique reference rolls the second one back).
 */
export async function chargeResumeDownload(userId: string, version: string, label: string): Promise<DownloadCharge> {
  const cost = toMicros(RESUME_DOWNLOAD_USD);
  const ref = reference(userId, version);
  try {
    return await prisma.$transaction(async (tx) => {
      if (await tx.creditTransaction.findUnique({ where: { reference: ref } })) return "already-paid" as const;
      const { count } = await tx.user.updateMany({ where: { id: userId, creditMicros: { gte: cost } }, data: { creditMicros: { decrement: cost } } });
      if (!count) return "insufficient" as const;
      await tx.creditTransaction.create({ data: { userId, kind: "RESUME", amountMicros: -cost, description: `Resume download: ${label}`, reference: ref } });
      return "charged" as const;
    });
  } catch (err) {
    // Another click for the same version won the race: it's paid for.
    if (String(err).includes("Unique constraint") || String(err).includes("WriteConflict")) return "already-paid";
    throw err;
  }
}
