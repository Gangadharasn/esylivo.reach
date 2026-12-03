import { Briefcase, Coins, FlaskConical, GraduationCap, Sparkles, Wallet } from "lucide-react";
import Link from "next/link";
import { after } from "next/server";

import { Logo } from "@/components/logo";
import { BottomNav, UserMenu } from "@/components/mobile-nav";
import { NavLinks } from "@/components/nav-links";
import { ProfileImport } from "@/components/profile-import";
import { StagePicker } from "@/components/stage-picker";
import { isAdmin } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { careerStage, jobWhereForStage, STAGE_INFO, type CareerStage } from "@/lib/career";
import { formatCredits } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { profileCourse } from "@/lib/queries";
import { affordableResults, autoSearchDue, claimSearch, runSearch } from "@/lib/search";

// The automatic job search runs after the response on page loads; give it time to finish.
export const maxDuration = 300;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Logged-in visits keep results fresh: search in the background when the last one is old.
  if (autoSearchDue(user) && (await claimSearch(user.id))) after(() => runSearch(user.id));
  // Same jobs as the "To apply" tab on /jobs, so the badge matches the list.
  const newCount = await prisma.jobPost.count({ where: { userId: user.id, AND: [jobWhereForStage(user.careerStage)], status: { in: ["NEW", "FAILED"] } } });
  const credits = formatCredits(user.creditMicros);
  const lowCredit = !affordableResults(user);
  const isPro = user.plan === "PRO";

  return (
    <div className="min-h-screen md:flex">
      {/* Tablet and desktop: sidebar with the main sections only. */}
      <aside className="hidden border-r border-slate-200/80 bg-white md:sticky md:top-0 md:flex md:h-screen md:w-[248px] md:shrink-0 md:flex-col">
        <div className="flex h-16 items-center px-5">
          <Link href="/dashboard">
            <Logo />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4 pt-2">
          <NavLinks newCount={newCount} admin={isAdmin(user)} />
        </div>
        <WalletCard credits={credits} low={lowCredit} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar: credits and the account menu (billing, settings, log out). */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl sm:px-6 md:h-16 md:px-10">
          <Link href="/dashboard" className="md:hidden">
            <Logo size={30} />
          </Link>
          <p className="hidden text-sm text-slate-500 md:block">
            Welcome back, <span className="font-semibold text-slate-900">{user.name.split(" ")[0]}</span>
          </p>
          <div className="flex items-center gap-2 sm:gap-3">
            <StageBadge stage={careerStage(user.careerStage)} />
            <Link
              href="/billing"
              title={lowCredit ? "Low on credit: top up to keep searching" : "Search credit left"}
              className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200"
            >
              <Coins className="size-4 text-slate-500" /> {credits}
              <span className="hidden font-medium opacity-70 lg:inline">credit</span>
            </Link>
            {isPro ? <span className="hidden rounded-full bg-gradient-to-r from-brand-600 to-brand-500 px-2.5 py-1 text-xs font-bold text-white sm:inline">PRO</span> : null}
            <span className="hidden h-6 w-px bg-slate-200 sm:block" />
            <UserMenu name={user.name} email={user.email} plan={isPro ? "Pro plan" : "Pay as you go"} />
          </div>
        </header>

        {user.testMode && isAdmin(user) ? (
          <Link
            href="/admin"
            className="flex items-center justify-center gap-2 bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-amber-950 hover:bg-amber-300"
          >
            <FlaskConical className="size-4" /> Test mode is ON: applications go to {user.email}, not to recruiters. Turn off in Admin.
          </Link>
        ) : null}

        <main className="flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 md:px-10 md:pb-10 md:pt-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      <BottomNav newCount={newCount} />

      {/* First ask Student / Fresher / Experienced (everyone who hasn't chosen, new or existing). */}
      {!user.careerStageSetAt ? (
        <StagePicker course={profileCourse(user)} title={user.jobKeywords.split("\n")[0] || user.headline} />
      ) : /* Then, on first login: offer to import a resume or LinkedIn profile, or fill in manually. */
      !user.onboardedAt && !user.headline && !user.skills && user.experience === "[]" ? (
        <ProfileImport variant="modal" />
      ) : null}
    </div>
  );
}

const STAGE_BADGE: Record<CareerStage, { icon: typeof Briefcase; className: string }> = {
  STUDENT: { icon: GraduationCap, className: "bg-violet-100 text-violet-800 ring-violet-300 hover:bg-violet-200" },
  FRESHER: { icon: Sparkles, className: "bg-emerald-100 text-emerald-800 ring-emerald-300 hover:bg-emerald-200" },
  EXPERIENCED: { icon: Briefcase, className: "bg-sky-100 text-sky-800 ring-sky-300 hover:bg-sky-200" },
};

/** Who the app is set up for (Student · Fresher · Experienced), always visible; click to change it. */
function StageBadge({ stage }: { stage: CareerStage }) {
  const { icon: Icon, className } = STAGE_BADGE[stage];
  return (
    <Link
      href="/settings#search"
      title={`${STAGE_INFO[stage].label} mode: ${STAGE_INFO[stage].hint} Click to change.`}
      className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold ring-1 transition-colors sm:px-3 sm:text-sm ${className}`}
    >
      <Icon className="size-4" />
      {STAGE_INFO[stage].label}
    </Link>
  );
}

/**
 * Compact wallet at the bottom of the sidebar: balance and a top-up button. Kept small so the
 * whole menu fits without scrolling; "Low credit" shows only when a search can't run.
 */
function WalletCard({ credits, low }: { credits: string; low: boolean }) {
  return (
    <div className="p-3">
      <Link href="/billing#add-credit" className="group block rounded-xl bg-white px-3 py-2.5 ring-1 ring-slate-200 transition-colors hover:ring-slate-300">
        <span className="flex items-center justify-between gap-2">
          <span>
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <Wallet className="size-3" /> Wallet
            </span>
            <span className="block text-lg font-bold leading-tight tracking-tight text-slate-900">{credits}</span>
          </span>
          {low ? (
            <span className="whitespace-nowrap rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-200">Low credit</span>
          ) : null}
        </span>
        <span className="mt-2 flex items-center justify-center rounded-lg bg-brand-600 py-1.5 text-sm font-semibold text-white transition-colors group-hover:bg-brand-500">
          Add credit
        </span>
      </Link>
    </div>
  );
}
