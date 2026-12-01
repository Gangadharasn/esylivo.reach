import type { Metadata } from "next";

import { PreferencesForm } from "@/app/(app)/jobs/preferences-form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { googleConfigured } from "@/lib/google";
import { formatCredits } from "@/lib/pricing";
import { searchCostEstimate, searchKeywords } from "@/lib/search";
import { parseSources } from "@/lib/sources";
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
      <PageHeader title="Settings" description="What to search for, how to apply, and how much to automate." />
      <div className="mb-6">
        <PreferencesForm
          section
          p={{
            jobKeywords: user.jobKeywords,
            suggested: searchKeywords({ ...user, jobKeywords: "" }).join("\n") || "react developer\nnode.js developer",
            jobLocation: user.jobLocation,
            postedLimit: user.postedLimit,
            postsPerQuery: user.postsPerQuery,
            jobsOnly: user.jobsOnly,
            autoSearch: user.autoSearch,
            jobSources: parseSources(user.jobSources),
            costEstimate: formatCredits(searchCostEstimate(user)),
            credits: formatCredits(user.creditMicros),
          }}
        />
      </div>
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
