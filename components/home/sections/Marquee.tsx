import { brand } from "@/components/home/content";
import { LogoMark } from "@/components/logo";
import { SourceLogo } from "@/components/source-logo";

// Each job site's own mark; the tagline gets the app's logo.
const SITE_KEYS: Record<string, string> = { LinkedIn: "LINKEDIN", Naukri: "NAUKRI", Indeed: "INDEED", Foundit: "FOUNDIT" };
const siteKey = (label: string) => Object.entries(SITE_KEYS).find(([name]) => label.startsWith(name))?.[1];

/** Endless strip of the tagline and job sites, each with its logo. The second copy is hidden from screen readers. */
export function Marquee() {
  const items = [brand.tagline, ...brand.sites, brand.tagline, ...brand.sites];
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0">
      {items.map((t, i) => {
        const key = siteKey(t);
        return (
          <li key={i} aria-hidden={i > 0 || undefined} className="t-body-lg text-jh-faint flex items-center gap-4 px-8 py-6 whitespace-nowrap">
            {key ? <SourceLogo source={key} size={26} /> : <LogoMark size={28} className="rounded-[8px] ring-1 ring-white/15" />}
            <span className={key ? "" : "font-semibold text-jh-surface"}>{t}</span>
          </li>
        );
      })}
    </ul>
  );
  return (
    <div className="bg-jh-night-raised overflow-hidden">
      <div className="animate-marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
