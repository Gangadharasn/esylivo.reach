import { ArrowRight, CheckCircle2, FileText, FileUp, MapPin } from "lucide-react";
import { createHash } from "node:crypto";

import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/badges";
import { ProfileImport } from "@/components/profile-import";
import { requireUser } from "@/lib/auth";
import { profileGaps, toProfile } from "@/lib/profile";

import { ProfileEditor } from "./profile-editor";

export const metadata: Metadata = { title: "Profile" };


export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string; imported?: string }> }) {
  const user = await requireUser();
  const { welcome, imported } = await searchParams;
  const profile = toProfile(user);
  const gaps = profileGaps(profile);
  // profileGaps checks five things (four for students and freshers); the meter shows how many are done.
  const checks = profile.careerStage === "STUDENT" || profile.careerStage === "FRESHER" ? 4 : 5;
  const pct = Math.round(((checks - gaps.length) / checks) * 100);
  const first = user.name.split(" ")[0];

  return (
    <>
      {/* Header: who you are, how complete the profile is, and the way to the resume. */}
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-xl shadow-black/10 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <span className="rounded-full ring-4 ring-white/10">
              <Avatar name={user.name} size={64} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-brand-300">{welcome ? `Welcome, ${first}! Let's build your profile` : "Your profile"}</p>
              <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">{profile.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/60">
                <span>{profile.headline || "Add a headline, like “Full Stack Developer”"}</span>
                {profile.location ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" /> {profile.location}
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <div className="w-full min-w-56 sm:w-64">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-white/70">Profile strength</span>
                <span className="font-semibold">{pct}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-xs text-white/50">
                {gaps.length ? (
                  <>Add your {gaps.join(", ")} for stronger resumes and match scores.</>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <CheckCircle2 className="size-3.5" /> Everything a strong resume needs is here.
                  </span>
                )}
              </p>
            </div>
            <Link
              href="/resume"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-brand-50"
            >
              <FileText className="size-4 text-brand-600" /> View resume <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Imports come from the first-login popup or the panel below; the editor shows what came through. */}
      {imported ? (
        <p className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <strong>Imported.</strong> Check each section below, fix anything that came through wrong, add your CTC under{" "}
          <strong>For recruiters</strong> if you like, and save.
        </p>
      ) : null}

      <details className="group mb-6" open={gaps.length >= 3 && !imported}>
        <summary className="list-none [&::-webkit-details-marker]:hidden">
          <span className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-card ring-1 ring-slate-200 hover:bg-slate-50">
            <FileUp className="size-4 text-brand-600" /> Import from resume or LinkedIn
          </span>
        </summary>
        <section className="mt-3 rounded-2xl bg-white shadow-card ring-1 ring-slate-200">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold tracking-tight text-slate-900">Import your details</h2>
            <p className="mt-0.5 text-sm text-slate-500">Fills in the sections below. You can edit everything before saving.</p>
          </div>
          <ProfileImport variant="inline" />
        </section>
      </details>

      {/* Keyed on the saved data so the form reloads after an import (it keeps its own state otherwise). */}
      <ProfileEditor key={createHash("sha1").update(JSON.stringify(profile)).digest("hex")} initial={profile} />
    </>
  );
}
