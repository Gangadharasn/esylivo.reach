"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { templateById } from "@/lib/resume-templates";

export async function saveTemplateAction(id: string) {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { resumeTemplate: templateById(id).id } });
  revalidatePath("/resume");
}
