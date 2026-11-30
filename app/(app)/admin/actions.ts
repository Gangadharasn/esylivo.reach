"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

/** Turns admin test mode on or off for the signed-in admin only. */
export async function setTestModeAction(on: boolean) {
  const admin = await requireAdmin();
  await prisma.user.update({ where: { id: admin.id }, data: { testMode: on } });
  revalidatePath("/", "layout");
}
