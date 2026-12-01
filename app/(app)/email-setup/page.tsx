import type { Metadata } from "next";

import { PageHeader } from "@/components/ui";
import { aiEnabled } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { emailContext } from "@/lib/outreach";
import { prisma } from "@/lib/prisma";
import { DEFAULT_BODY, DEFAULT_SUBJECT } from "@/lib/templates";

import { EmailSetupForm } from "./email-setup-form";

export const metadata: Metadata = { title: "Email setup" };

export default async function EmailSetupPage() {
  const user = await requireUser();
  // Preview with one of the user's real jobs (best match with an email), or a sample.
  const job =
    (await prisma.jobPost.findFirst({
      where: { userId: user.id, emails: { not: "" } },
      orderBy: { matchScore: "desc" },
      select: { authorName: true, jobTitle: true, matchedSkills: true, company: true, source: true, location: true, experience: true, emails: true },
    })) ?? null;
  const sample = job ?? {
    authorName: "Priya Sharma",
    jobTitle: "Senior React Developer",
    matchedSkills: user.skills.split(",").slice(0, 3).join(","),
    company: "TechCorp",
    source: "LINKEDIN",
    location: "Bengaluru",
    experience: "4-7 Yrs",
    emails: "priya@techcorp.example",
  };

  return (
    <>
      <PageHeader
        title="Email setup"
        description="What recruiters receive with your tailored resume. Placeholders are filled in for each job, and empty details are left out."
      />
      <EmailSetupForm
        initialSubject={user.emailSubject || DEFAULT_SUBJECT}
        initialBody={user.emailBody || DEFAULT_BODY}
        defaultSubject={DEFAULT_SUBJECT}
        defaultBody={DEFAULT_BODY}
        ctx={emailContext(user, sample)}
        previewTo={sample.emails.split(",")[0]}
        previewIsSample={!job}
        missing={[!user.currentCtc && "current CTC", !user.expectedCtc && "expected CTC", !user.noticePeriod && "notice period"].filter(Boolean) as string[]}
        ai={aiEnabled()}
      />
    </>
  );
}
