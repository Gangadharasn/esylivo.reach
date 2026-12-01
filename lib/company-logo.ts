import "server-only";

import { prisma } from "@/lib/prisma";

// Finds a company's website from its name, so a job card can show the real logo (the site's icon)
// when the listing has none. Results, including "no confident match", are cached in CompanyDomain.

const SUFFIXES = /\b(pvt|private|ltd|limited|inc|llp|llc|co|corp|corporation|company|plc|gmbh|india|technologies|technology|solutions|services|software|group|\d+)\b\.?/g;

/** "Array Management Consultants Pvt. Ltd." -> "array management consultants" */
export const normalise = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9& ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const core = (name: string) => normalise(name).replace(SUFFIXES, " ").replace(/\s+/g, " ").trim();

type Suggestion = { name: string; domain: string };

async function suggest(query: string): Promise<Suggestion[]> {
  try {
    const res = await fetch(`https://autocomplete.clearbit.com/v1/companies/suggest?query=${encodeURIComponent(query)}`, {
      signal: AbortSignal.timeout(4000),
    });
    return res.ok ? ((await res.json()) as Suggestion[]) : [];
  } catch {
    return [];
  }
}

// Business sites only: skips foreign country, university and other look-alike sites.
const BUSINESS_TLD = /\.(com|in|co\.in|io|ai|co|net|org|tech|app|dev)$/i;

// Prefer an Indian or .com site when several companies share the name.
const tldRank = (d: string) => (d.endsWith(".in") || d.endsWith(".co.in") ? 0 : d.endsWith(".com") ? 1 : 2);

/**
 * Only accepts a confident match, never a loose guess: the suggestion has exactly the company's full
 * name, or the website itself is the company's name (siemens.com for "Siemens PLM Software").
 */
async function lookup(name: string): Promise<string> {
  const full = normalise(name);
  if (core(name).length < 2) return "";
  // Try the full name, then drop trailing words ("Siemens PLM Software" -> "Siemens PLM" -> "Siemens").
  const words = full.split(" ");
  for (let n = words.length; n >= 1; n--) {
    const query = words.slice(0, n).join(" ");
    const compact = core(query).replace(/[^a-z0-9]/g, "");
    if (compact.length < 3) break;
    const good = (await suggest(query)).filter(
      (s) =>
        s.domain &&
        BUSINESS_TLD.test(s.domain) &&
        (normalise(s.name) === full || (core(s.name) === core(query) && s.domain.toLowerCase().split(".").includes(compact))),
    );
    if (good.length) return good.sort((a, b) => tldRank(a.domain) - tldRank(b.domain))[0].domain;
  }
  return "";
}

const memory = new Map<string, string>();

/** The company's website domain, or "" when there's no confident match. */
export async function domainForCompany(name: string): Promise<string> {
  const key = normalise(name);
  if (!key) return "";
  const hit = memory.get(key);
  if (hit !== undefined) return hit;

  const cached = await prisma.companyDomain.findUnique({ where: { key } });
  if (cached) {
    memory.set(key, cached.domain);
    return cached.domain;
  }
  const domain = await lookup(name);
  memory.set(key, domain);
  await prisma.companyDomain.upsert({ where: { key }, create: { key, domain }, update: { domain, checkedAt: new Date() } }).catch(() => {});
  return domain;
}

/** A sharp icon for a website (Google's favicon service scales up to 128px). */
export const iconUrl = (domain: string) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
