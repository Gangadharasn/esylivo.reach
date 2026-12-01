import { ArrowRight, Coins, FlaskConical, Sparkles } from "lucide-react";
import Link from "next/link";
import { after } from "next/server";

import { Logo } from "@/components/logo";
import { BottomNav, UserMenu } from "@/components/mobile-nav";
import { NavLinks } from "@/components/nav-links";
import { ProfileImport } from "@/components/profile-import";
import { isAdmin } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { formatCredits } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { affordableResults, autoSearchDue, claimSearch, runSearch } from "@/lib/search";

// The automatic job search runs after the response on page loads; give it time to finish.
export const maxDuration = 300;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Logged-in visits keep results fresh: search in the background when the last one is old.
  if (autoSearchDue(user) && (await claimSearch(user.id))) after(() => runSearch(user.id));
  // Same jobs as the "To apply" tab on /jobs, so the badge matches the list.
  const newCount = await prisma.jobPost.count({ where: { userId: user.id, status: { in: ["NEW", "FAILED"] } } });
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
        {!isPro ? <UpgradeCard /> : null}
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
            <UserMenu name={user.name} email={user.email} plan={isPro ? "Pro plan" : "Free plan"} />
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

      {/* First login: offer to import a resume or LinkedIn profile, or fill in manually. */}
      {!user.onboardedAt && !user.headline && !user.skills && user.experience === "[]" ? <ProfileImport variant="modal" /> : null}
    </div>
  );
}

/** Pro offer at the bottom of the sidebar (free plan only); the one place the app asks people to upgrade. */
function UpgradeCard() {
  return (
    <div className="p-3">
      <Link href="/billing" className="group relative block overflow-hidden rounded-2xl bg-ink p-4 text-white">
        <div className="pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-brand-500/50 blur-2xl transition-transform group-hover:scale-110" />
        <div className="relative">
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/20 px-2 py-0.5 text-[11px] font-semibold text-brand-300 ring-1 ring-brand-400/30">
            <Sparkles className="size-3" /> Pro
          </span>
          <p className="mt-2.5 font-semibold leading-snug">Keep the job search running</p>
          <p className="mt-1 text-xs leading-relaxed text-white/60">$10 of search credit every month, automatic search and auto-apply.</p>
          <span className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 py-2 text-sm font-semibold transition-colors group-hover:bg-brand-500">
            Upgrade for $10/mo <ArrowRight className="size-4" />
          </span>
        </div>
      </Link>
    </div>
  );
}
