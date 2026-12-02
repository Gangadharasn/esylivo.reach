import {
  Bookmark,
  Briefcase,
  ChevronDown,
  Coins,
  Gift,
  GraduationCap,
  LayoutDashboard,
  Mail,
  MapPin,
  MoreVertical,
  ScanText,
  Search,
  SlidersHorizontal,
  UserRound,
  FileText,
  Wallet,
} from "lucide-react";

import { productPreview } from "@/components/home/content";
import { Button } from "@/components/home/ui/Button";
import { Reveal, ScaleIn } from "@/components/home/ui/Reveal";
import { StripeField } from "@/components/home/ui/StripeField";
import { WordReveal } from "@/components/home/ui/WordReveal";
import { CompanyLogo } from "@/components/company-logo";
import { LogoMark } from "@/components/logo";
import { SourceLogo } from "@/components/source-logo";
import { TechChip } from "@/components/tech-chip";

// Illustrative jobs, drawn like the app's own job cards.
const jobs = [
  { title: "Senior React Developer", company: "Razorpay", domain: "razorpay.com", source: "LINKEDIN", place: "Bengaluru", exp: "4-7 yrs", match: 92, posted: "2h ago", skills: ["React", "TypeScript", "Node.js"], email: true },
  { title: "Backend Engineer (Go)", company: "Swiggy", domain: "swiggy.com", source: "NAUKRI", place: "Bengaluru", exp: "3-6 yrs", match: 86, posted: "5h ago", skills: ["Go", "Kafka", "PostgreSQL"], email: true },
  { title: "Full Stack Developer", company: "Zoho", domain: "zoho.com", source: "INDEED", place: "Chennai", exp: "2-5 yrs", match: 79, posted: "1d ago", skills: ["Java", "Spring", "React"], email: false },
  { title: "Data Engineer", company: "Flipkart", domain: "flipkart.com", source: "FOUNDIT", place: "Hyderabad", exp: "3-5 yrs", match: 74, posted: "1d ago", skills: ["Python", "AWS", "Docker"], email: true },
];

const groups = [
  { title: "Find work", items: [{ Icon: LayoutDashboard, label: "Dashboard" }, { Icon: Search, label: "Jobs", badge: "99+" }, { Icon: Briefcase, label: "Applications" }] },
  {
    title: "Get ready",
    items: [
      { Icon: UserRound, label: "Profile" },
      { Icon: FileText, label: "Resume" },
      { Icon: Mail, label: "Email setup" },
      { Icon: ScanText, label: "ATS check" },
      { Icon: GraduationCap, label: "Interview prep" },
    ],
  },
  { title: "Earn", items: [{ Icon: Gift, label: "Refer & earn" }] },
];

const tone = (m: number) => (m >= 85 ? "text-emerald-600" : m >= 75 ? "text-brand-600" : "text-amber-600");

/** A drawn (not screenshotted) copy of the app's Jobs screen, in its own look. */
function DashboardMock() {
  return (
    <div aria-hidden className="pointer-events-none flex aspect-[1.5686] w-full overflow-hidden rounded-xl bg-slate-50 text-left shadow-2xl ring-1 ring-white/10 select-none">
      {/* Sidebar */}
      <aside className="hidden w-[21%] flex-col border-r border-slate-200 bg-white px-3 py-4 tab:flex">
        <div className="mb-4 flex items-center gap-2 px-1.5">
          <LogoMark size={22} />
          <span className="text-[13px] font-bold tracking-tight text-slate-900">
            Esylivo <span className="font-medium text-brand-500">JobHunt</span>
          </span>
        </div>
        <div className="flex flex-col gap-3">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="mb-1 px-2 text-[8px] font-semibold tracking-wider text-slate-400 uppercase">{g.title}</p>
              {g.items.map(({ Icon, label, ...rest }) => {
                const on = label === "Jobs";
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-2 rounded-lg px-2 py-[5px] text-[10.5px] font-medium ${on ? "bg-brand-50 text-brand-700" : "text-slate-600"}`}
                  >
                    <Icon className="size-3" />
                    <span className="flex-1">{label}</span>
                    {"badge" in rest ? <span className="rounded-full bg-brand-500 px-1.5 text-[8px] font-bold text-white">{rest.badge}</span> : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-auto rounded-xl bg-gradient-to-br from-neutral-900 to-[#3a1a06] p-3 text-white">
          <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-1.5 py-0.5 text-[8px] font-semibold">
            <Wallet className="size-2.5" /> Wallet
          </span>
          <p className="mt-1.5 text-[10px] leading-tight font-bold">Keep the job search running</p>
          <span className="mt-2 block rounded-lg bg-brand-600 py-1 text-center text-[9px] font-semibold">Add credit →</span>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
          <p className="text-[10px] text-slate-500">
            Welcome back, <span className="font-semibold text-slate-800">Priya</span>
          </p>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-700">
              <Coins className="size-2.5 text-brand-600" /> $12.40 credit
            </span>
            <span className="flex size-5 items-center justify-center rounded-full bg-brand-100 text-[8px] font-bold text-brand-700">PS</span>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 tab:p-5">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[15px] font-bold tracking-tight text-slate-900 tab:text-lg">Jobs</p>
              <p className="text-[9px] text-slate-500">128 matches from 4 sites · updated 12 min ago</p>
            </div>
            <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-[9px] font-semibold text-white">Search now</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[9px] text-slate-400 ring-1 ring-slate-200">
              <Search className="size-3" /> Search title, company or skill
            </div>
            {["Has email", "Match 70%+"].map((f, i) => (
              <span key={f} className={`hidden rounded-lg px-2 py-1.5 text-[9px] font-semibold ring-1 tab:inline ${i === 0 ? "bg-brand-50 text-brand-700 ring-brand-200" : "bg-white text-slate-600 ring-slate-200"}`}>
                {f}
              </span>
            ))}
            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1.5 text-[9px] font-semibold text-slate-600 ring-1 ring-slate-200">
              <SlidersHorizontal className="size-2.5" /> Newest <ChevronDown className="size-2.5" />
            </span>
          </div>

          <div className="grid min-h-0 grid-cols-1 gap-2.5 tab:grid-cols-2">
            {jobs.map((j, i) => (
              <div key={j.title} className={`rounded-xl bg-white p-3 ring-1 ring-slate-200 ${i > 1 ? "hidden tab:block" : ""}`}>
                <div className="flex items-start gap-2.5">
                  <CompanyLogo name={j.company} domain={j.domain} lookup={false} size={28} className="rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-bold text-slate-900">{j.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[9px] text-slate-500">
                      {j.company} · <SourceLogo source={j.source} size={10} />
                    </p>
                  </div>
                  <span className={`text-[11px] font-bold tabular-nums ${tone(j.match)}`}>{j.match}%</span>
                  <MoreVertical className="size-3 text-slate-400" />
                </div>
                <p className="mt-2 flex items-center gap-2 text-[9px] text-slate-500">
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin className="size-2.5" /> {j.place}
                  </span>
                  <span>{j.exp}</span>
                  <span className="ml-auto">{j.posted}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {j.skills.map((s) => (
                    <TechChip key={s} skill={s} className="px-1.5 py-0.5 text-[8.5px] [&_img]:size-2.5" />
                  ))}
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                  {j.email ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[8.5px] font-medium text-emerald-700">
                      <Mail className="size-2.5" /> Recruiter email
                    </span>
                  ) : (
                    <span className="text-[8.5px] text-slate-400">Apply on site</span>
                  )}
                  <Bookmark className="ml-auto size-3 text-slate-400" />
                  <span className="rounded-md bg-brand-600 px-2 py-0.5 text-[9px] font-semibold text-white">Apply</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPreview() {
  return (
    <section className="relative flex flex-col items-center gap-16 overflow-hidden bg-jh-night px-4 py-[120px] tab:px-[120px]">
      <StripeField tint="var(--jh-night)" />
      <div className="relative flex w-full max-w-[600px] flex-col items-center gap-4 text-center">
        <WordReveal lines={[productPreview.headline]} className="t-h2 w-full text-jh-surface" />
        <Reveal delay={0.2} className="flex w-full max-w-[400px] gap-2 tab:px-10">
          <Button href={productPreview.login.href} variant="outline-dark" className="flex-1">
            {productPreview.login.label}
          </Button>
          <Button href={productPreview.signup.href} variant="light" className="flex-1">
            {productPreview.signup.label}
          </Button>
        </Reveal>
      </div>
      <ScaleIn from={1.15} className="relative w-full max-w-[1000px]">
        <DashboardMock />
      </ScaleIn>
    </section>
  );
}
