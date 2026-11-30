"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { decrypt, encrypt } from "@/lib/crypto";
import { revokeToken } from "@/lib/google";
import { deliver, senderAddress, smtpReady } from "@/lib/outreach";
import { prisma } from "@/lib/prisma";
import { fieldErrors, settingsSchema } from "@/lib/validators";

export type SettingsState = { errors?: Record<string, string>; saved?: boolean; tested?: string } | undefined;

export async function saveSettingsAction(_: SettingsState, formData: FormData): Promise<SettingsState> {
  const user = await requireUser();
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { smtpPass, ...rest } = parsed.data;

  await prisma.user.update({
    where: { id: user.id },
    data: {
      ...rest,
      // A blank password keeps the saved one; "clear" removes it.
      // Gmail shows App Passwords with spaces; they work without them.
      ...(smtpPass ? { smtpPass: smtpPass === "clear" ? "" : encrypt(smtpPass.replace(/\s+/g, "")) } : {}),
    },
  });
  revalidatePath("/", "layout");
  return { saved: true };
}

/** Sends a test email to the user themselves with the saved SMTP settings. */
export async function testEmailAction() {
  const user = await requireUser();
  if (!smtpReady(user)) return { error: "Connect Gmail or save your email login first." };
  try {
    await deliver(user, {
      to: user.email,
      subject: "Esylivo JobHunt is connected ✔",
      text: `Your email is set up. Applications will be sent from ${senderAddress(user)}.`,
    });
    return { ok: `Test email sent to ${user.email}.` };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      error: /Invalid login|535|Username and Password/i.test(message)
        ? "Login failed. For Gmail, turn on 2-Step Verification and use an App Password, not your normal password."
        : `Couldn't send: ${message.slice(0, 160)}`,
    };
  }
}

/** Stops sending through Gmail and revokes the app's access. */
export async function disconnectGmailAction() {
  const user = await requireUser();
  const token = decrypt(user.gmailRefreshToken);
  if (token) await revokeToken(token);
  await prisma.user.update({ where: { id: user.id }, data: { gmailRefreshToken: "", gmailEmail: "" } });
  revalidatePath("/", "layout");
}
