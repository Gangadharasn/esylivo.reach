import type { Metadata } from "next";

import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { googleConfigured } from "@/lib/google";
import { DEFAULT_BODY, DEFAULT_SUBJECT } from "@/lib/templates";

import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

const GMAIL_NOTICES: Record<string, { tone: "ok" | "error"; text: string }> = {
  connected: { tone: "ok", text: "Gmail connected. Applications will be sent from your Gmail." },
  denied: { tone: "error", text: "Gmail wasn't connected: please tick “Send email on your behalf” on Google's screen." },
  cancelled: { tone: "error", text: "Gmail connection was cancelled." },
  failed: { tone: "error", text: "Couldn't connect Gmail. Please try again." },
  unavailable: { tone: "error", text: "Google sign-in isn't set up on this server yet." },
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ gmail?: string }> }) {
  const user = await requireUser();
  const { gmail } = await searchParams;
  return (
    <>
      <PageHeader title="Settings" description="Connect Gmail and decide how much to automate." />
      <SettingsForm
        v={{
          gmailEmail: user.gmailRefreshToken ? user.gmailEmail : "",
          googleAvailable: googleConfigured(),
          gmailNotice: gmail ? (GMAIL_NOTICES[gmail] ?? null) : null,
          smtpHost: user.smtpHost,
          smtpPort: user.smtpPort,
          smtpUser: user.smtpUser,
          hasSmtpPass: Boolean(user.smtpPass),
          fromName: user.fromName,
          emailSubject: user.emailSubject,
          emailBody: user.emailBody,
          defaultSubject: DEFAULT_SUBJECT,
          defaultBody: DEFAULT_BODY,
          dailyLimit: user.dailyLimit,
          minMatch: user.minMatch,
          autoSend: user.autoSend,
        }}
      />
    </>
  );
}
