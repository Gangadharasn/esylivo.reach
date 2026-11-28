import {
  Briefcase,
  GraduationCap,
  LayoutDashboard,
  Mail,
  Phone,
  ScanText,
  Search,
  User,
} from "lucide-react";

import { brand, productPreview } from "@/components/home/content";
import { Button } from "@/components/home/ui/Button";
import { Reveal, ScaleIn } from "@/components/home/ui/Reveal";
import { StripeField } from "@/components/home/ui/StripeField";
import { WordReveal } from "@/components/home/ui/WordReveal";

// Illustrative rows showing the jobs table.
const rows = [
  { title: "React Developer", site: "LinkedIn", place: "Bengaluru", email: true, phone: true, match: 92 },
  { title: "Data Analyst", site: "Naukri", place: "Pune", email: true, phone: false, match: 84 },
  { title: "Node.js Engineer", site: "Indeed India", place: "Hyderabad", email: true, phone: true, match: 79 },
  { title: "QA Engineer", site: "Foundit", place: "Chennai", email: false, phone: true, match: 71 },
  { title: "Product Designer", site: "LinkedIn", place: "Remote", email: true, phone: false, match: 68 },
];

const menu = [
  { Icon: LayoutDashboard, label: "Dashboard" },
  { Icon: Search, label: "Jobs" },
  { Icon: Briefcase, label: "Applications" },
  { Icon: ScanText, label: "ATS check" },
  { Icon: GraduationCap, label: "Prep" },
  { Icon: User, label: "Profile" },
];

/** A drawn (not screenshotted) preview of the jobs table. */
function DashboardMock() {
  return (
    <div aria-hidden className="flex aspect-[1.5686] w-full overflow-hidden rounded-lg bg-jh-surface text-left">
      <aside className="hidden w-[22%] flex-col gap-1 border-r border-jh-line-soft bg-jh-page p-4 tab:flex">
        <div className="mb-4 text-sm font-bold tracking-tight text-jh-ink">{brand.name}</div>
        {menu.map(({ Icon, label }, i) => (
          <div
            key={label}
            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold ${
              i === 1 ? "bg-jh-night text-white" : "text-jh-muted"
            }`}
          >
            <Icon className="size-3.5" />
            {label}
          </div>
        ))}
      </aside>
      <div className="flex flex-1 flex-col gap-3 p-3 tab:p-6">
        <div className="flex items-center gap-2 rounded-full border border-jh-line px-3 py-2 text-xs text-jh-subtle">
          <Search className="size-3.5" /> React developer, Bengaluru, posted this week
        </div>
        <div className="flex flex-wrap gap-2">
          {["All sites", "Has email", "Has mobile", "Match 70%+"].map((f, i) => (
            <span
              key={f}
              className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                i === 1 ? "border-jh-accent text-jh-accent" : "border-jh-line text-jh-muted"
              }`}
            >
              {f}
            </span>
          ))}
        </div>
        <div className="flex flex-col divide-y divide-jh-line-soft rounded-xl border border-jh-line-soft">
          {rows.map((r) => (
            <div key={r.title} className="flex items-center gap-3 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-jh-ink">{r.title}</div>
                <div className="truncate text-[10px] text-jh-subtle">
                  {r.site} · {r.place}
                </div>
              </div>
              <span className="hidden items-center gap-1 tab:flex">
                <Mail className={`size-3.5 ${r.email ? "text-jh-ink" : "text-jh-line"}`} />
                <Phone className={`size-3.5 ${r.phone ? "text-jh-ink" : "text-jh-line"}`} />
              </span>
              <span className="w-10 text-right text-[10px] font-bold text-jh-muted">{r.match}%</span>
              <span className="hidden rounded-full bg-jh-accent px-3 py-1 text-[10px] font-bold text-white tab:inline">
                Apply
              </span>
            </div>
          ))}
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
