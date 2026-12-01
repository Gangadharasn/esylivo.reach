import { Eye, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { profileGaps, toProfile } from "@/lib/profile";
import { templateById } from "@/lib/resume-templates";

import { TemplatePicker } from "../profile/template-picker";

export const metadata: Metadata = { title: "Resume" };

export default async function ResumePage() {
  const user = await requireUser();
  const gaps = profileGaps(toProfile(user));
  const current = templateById(user.resumeTemplate);

  return (
    <>
      <PageHeader
        title="Resume"
        description="Pick a design. For every job, your resume is rebuilt in this design with the skills and experience that job asks for first."
        action={
          <div className="flex gap-2">
            <Link href="/profile" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
              <PenLine className="size-4" /> Edit details
            </Link>
            <a
              href="/api/jobs/general/resume"
              target="_blank"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-fuchsia-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25"
            >
              <Eye className="size-4" /> Preview my resume
            </a>
          </div>
        }
      />
      {gaps.length ? (
        <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your resume is missing your <strong>{gaps.join(", ")}</strong>.{" "}
          <Link href="/profile" className="font-semibold underline">
            Add them in Profile
          </Link>
          .
        </p>
      ) : (
        <p className="mb-6 text-sm text-slate-500">
          Current design: <strong className="text-slate-800">{current.name}</strong>. All designs are single-column and ATS-friendly.
        </p>
      )}
      <TemplatePicker current={user.resumeTemplate} />
    </>
  );
}
