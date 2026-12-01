"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_BODY, DEFAULT_SUBJECT } from "@/lib/templates";
import { emailTemplateSchema, fieldErrors } from "@/lib/validators";

export async function saveEmailTemplateAction(input: { emailSubject: string; emailBody: string }) {
  const user = await requireUser();
  const parsed = emailTemplateSchema.safeParse(input);
  if (!parsed.success) return { error: Object.values(fieldErrors(parsed.error))[0] ?? "Check the email." };
  // Saving the default text unchanged stores "" so future improvements to the default still apply.
  const subject = parsed.data.emailSubject === DEFAULT_SUBJECT ? "" : parsed.data.emailSubject;
  const body = parsed.data.emailBody === DEFAULT_BODY ? "" : parsed.data.emailBody;
  await prisma.user.update({ where: { id: user.id }, data: { emailSubject: subject, emailBody: body } });
  revalidatePath("/email-setup");
  return { ok: true as const };
}
