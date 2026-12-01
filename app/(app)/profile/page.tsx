import { FileUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ProfileImport } from "@/components/profile-import";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { profileGaps, toProfile } from "@/lib/profile";

import { ProfileEditor } from "./profile-editor";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string; imported?: string }> }) {
  const user = await requireUser();
  const { welcome, imported } = await searchParams;
  const profile = toProfile(user);
  const gaps = profileGaps(profile);

  return (
    <>
      <PageHeader
        title={welcome ? `Welcome, ${user.name.split(" ")[0]}! Let's build your profile` : "Profile"}
        description="Your details, skills and experience. Every application builds a resume from this, tailored to the job."
        action={
          <Link href="/resume" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
            Choose resume design →
          </Link>
        }
      />
      {imported ? (
        <p className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <strong>Imported.</strong> Please check each section below, fix anything that came through wrong, add your CTC if you like, then click{" "}
          <strong>Save profile</strong>.
        </p>
      ) : gaps.length ? (
        <p className="mb-6 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          To get strong resumes and accurate match scores, add your <strong>{gaps.join(", ")}</strong>.
        </p>
      ) : null}

      <details className="group mb-6" open={gaps.length >= 3 && !imported}>
        <summary className="list-none [&::-webkit-details-marker]:hidden">
          <span className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-card ring-1 ring-slate-200 hover:ring-brand-300">
            <FileUp className="size-4 text-brand-600" /> Import from resume or LinkedIn
          </span>
        </summary>
        <Card className="mt-3">
          <CardHeader title="Import your details" description="Fills in the sections below. You can edit everything before saving." />
          <ProfileImport variant="inline" />
        </Card>
      </details>

      <ProfileEditor initial={profile} />
    </>
  );
}
