"use server";

import { revalidatePath } from "next/cache";

import { adminEmails, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

/** Turns admin test mode on or off for the signed-in admin only. */
export async function setTestModeAction(on: boolean) {
  const admin = await requireAdmin();
  await prisma.user.update({ where: { id: admin.id }, data: { testMode: on } });
  revalidatePath("/", "layout");
}

/**
 * Permanently deletes a user and everything that belongs to them (posts, applications, credit
 * history, study data, mock interviews, search logs). People they referred keep their accounts.
 * Admin accounts (ADMIN_EMAILS), including your own, can't be deleted here.
 * Their session stops working at once: every request looks the user up.
 */
export async function deleteUserAction(userId: string): Promise<{ error?: string; deleted?: string }> {
  const admin = await requireAdmin();
  if (typeof userId !== "string" || !userId) return { error: "No user selected." };
  if (userId === admin.id) return { error: "You can't delete your own account." };

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
  if (!user) return { error: "That user no longer exists." };
  if (adminEmails().includes(user.email.toLowerCase())) return { error: "Admin accounts can't be deleted here." };

  try {
    // MongoDB has no foreign keys: remove the children explicitly, all or nothing.
    await prisma.$transaction([
      prisma.application.deleteMany({ where: { userId } }),
      prisma.jobPost.deleteMany({ where: { userId } }),
      prisma.creditTransaction.deleteMany({ where: { userId } }),
      prisma.studyMark.deleteMany({ where: { userId } }),
      prisma.studyQuestion.deleteMany({ where: { userId } }),
      prisma.mockInterview.deleteMany({ where: { userId } }),
      prisma.searchLog.deleteMany({ where: { userId } }),
      prisma.user.updateMany({ where: { referredById: userId }, data: { referredById: null } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);
  } catch (err) {
    console.error("[admin] delete user failed", userId, err);
    return { error: "Couldn't delete the user. Nothing was removed; please try again." };
  }
  console.info(`[admin] ${admin.email} deleted user ${user.email} (${userId})`);
  revalidatePath("/admin");
  return { deleted: user.email };
}
