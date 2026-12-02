import { ArrowRight, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatCredits, RESUME_DOWNLOAD_USD, toMicros } from "@/lib/pricing";
import { profileGaps, toProfile } from "@/lib/profile";

import { ResumeStudio } from "./template-picker";

export const metadata: Metadata = { title: "Resume" };

export default async function ResumePage() {
  const user = await requireUser();
  const gaps = profileGaps(toProfile(user));

  return (
    <>
      <PageHeader
        title="Resume"
        description="Pick a design. For every job, your resume is rebuilt in this design with the skills and experience that job asks for first."
        action={
          <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
            Edit profile <ArrowRight className="size-4" />
          </Link>
        }
      />
      {gaps.length ? (
        <p className="mb-6 flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <Info className="mt-0.5 size-4 shrink-0" />
          <span>
            Your resume is missing your <strong>{gaps.join(", ")}</strong>.{" "}
            <Link href="/profile" className="font-medium underline">
              Add them to your profile
            </Link>{" "}
            and the preview updates.
          </span>
        </p>
      ) : null}
      <ResumeStudio current={user.resumeTemplate} price={formatCredits(toMicros(RESUME_DOWNLOAD_USD))} />
    </>
  );
}
