// Works out the hiring company, its website and its logo for a job card.

const FREE_MAIL = /^(gmail|googlemail|yahoo|ymail|rediffmail|hotmail|outlook|live|icloud|me|aol|protonmail|proton|zoho|mail|gmx|yandex)\./i;

/** "Talent Lead at TechCorp | Hiring" -> "TechCorp" */
export function companyFromHeadline(headline: string) {
  const m = headline.match(/(?:\bat\b|@)\s+([^|•·,()]+)/i);
  return m ? m[1].trim().replace(/\s+(hiring|is hiring).*$/i, "").slice(0, 60) : "";
}

/** The company website from a recruiter's work email; personal mailboxes give nothing. */
export function companyDomain(emails: string[]) {
  for (const e of emails) {
    const domain = e.split("@")[1]?.toLowerCase().trim();
    if (domain && !FREE_MAIL.test(domain) && !domain.endsWith(".example")) return domain;
  }
  return "";
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function companyInfo(p: { source: string; company: string; authorName: string; authorHeadline: string; authorAvatar: string; emails: string[] }) {
  const domain = companyDomain(p.emails);
  const isBoard = p.source !== "LINKEDIN";
  const company =
    p.company ||
    (isBoard ? p.authorName : "") ||
    companyFromHeadline(p.authorHeadline) ||
    (domain ? titleCase(domain.split(".")[0]) : "") ||
    p.authorName;
  // Job boards give a company logo; LinkedIn gives the poster's photo, which isn't a company logo.
  // A LinkedIn post with no company anywhere falls back to the poster's own name: never look that up.
  const lookup = isBoard || Boolean(p.company) || company !== p.authorName;
  return { company, domain, logo: isBoard ? p.authorAvatar : "", lookup };
}
