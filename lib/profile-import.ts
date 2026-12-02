import "server-only";

import { apifyConfigured, runActorWithFailover } from "@/lib/apify-tokens";
import { pdfText } from "@/lib/pdf-text";
import type { Profile } from "@/lib/profile";
import { parseResumeText, type ParsedResume } from "@/lib/resume-parse";
import { canonicalSkill } from "@/lib/skills";
import type { ProfileInput } from "@/lib/validators";

type Result = { ok: true; data: ParsedResume } | { ok: false; error: string };

/** Reads a resume PDF (or LinkedIn "Save to PDF" export) into profile fields. */
export async function importFromPdf(bytes: Uint8Array): Promise<Result> {
  let text = "";
  try {
    text = (await pdfText(bytes)).text;
  } catch {
    return { ok: false, error: "We couldn't open that PDF. Try exporting it again, or fill in your profile manually." };
  }
  if (text.replace(/\s/g, "").length < 80) {
    return { ok: false, error: "This PDF has almost no readable text (it may be a scanned image). Please fill in your profile manually." };
  }
  return { ok: true, data: parseResumeText(text) };
}

// ---------- LinkedIn (public profile URL via Apify, ~$0.004 per profile, no LinkedIn login) ----------

const LINKEDIN_ACTOR = "harvestapi~linkedin-profile-scraper";

export function linkedinProfileUrl(input: string) {
  const m = input.trim().match(/linkedin\.com\/in\/([A-Za-z0-9\-_%]+)/i);
  return m ? `https://www.linkedin.com/in/${m[1].replace(/\/$/, "")}` : null;
}

type DatePart = { month?: string; year?: number | string; text?: string } | null | undefined;
type LinkedinProfile = {
  firstName?: string;
  lastName?: string;
  headline?: string;
  about?: string;
  linkedinUrl?: string;
  location?: { linkedinText?: string; parsed?: { city?: string; state?: string; country?: string } } | null;
  experience?: { position?: string; companyName?: string; description?: string; startDate?: DatePart; endDate?: DatePart }[];
  education?: { schoolName?: string; degree?: string; fieldOfStudy?: string | null; period?: string; startDate?: DatePart; endDate?: DatePart }[];
  skills?: ({ name?: string } | string)[];
  certifications?: { title?: string; issuedBy?: string }[];
  projects?: { title?: string; name?: string; description?: string }[];
};

const dateText = (d: DatePart) => (d ? d.text || [d.month, d.year].filter(Boolean).join(" ") : "");
const cut = (s: string | undefined | null, n: number) => (s ?? "").trim().slice(0, n);

export function mapLinkedin(p: LinkedinProfile, url: string): ParsedResume {
  const experience = (p.experience ?? []).slice(0, 15).map((e) => ({
    role: cut(e.position, 120),
    company: cut(e.companyName, 120),
    start: cut(dateText(e.startDate), 30),
    end: cut(dateText(e.endDate) || (e.startDate ? "Present" : ""), 30),
    bullets: (e.description ?? "")
      .split(/\n+|•/)
      .map((b) => b.replace(/^[-*▪\s]+/, "").trim())
      .filter((b) => b.length > 3)
      .slice(0, 12)
      .map((b) => b.slice(0, 400)),
  }));
  const years = (p.experience ?? []).map((e) => Number(e.startDate?.year)).filter((y) => y > 1970);
  const location = p.location?.linkedinText || [p.location?.parsed?.city, p.location?.parsed?.country].filter(Boolean).join(", ");
  return {
    name: cut([p.firstName, p.lastName].filter(Boolean).join(" ").replace(/,.*$/, ""), 100),
    headline: cut(p.headline, 120),
    phone: "",
    email: "",
    location: cut(location, 100),
    linkedin: p.linkedinUrl || url,
    website: "",
    summary: cut(p.about, 1500),
    yearsExperience: years.length ? Math.max(0, new Date().getFullYear() - Math.min(...years)) : 0,
    skills: [...new Set((p.skills ?? []).map((s) => (typeof s === "string" ? s : s.name ?? "").trim()).filter(Boolean).map(canonicalSkill))].slice(0, 80),
    experience,
    education: (p.education ?? []).slice(0, 10).map((e) => ({
      degree: cut([e.degree, e.fieldOfStudy].filter(Boolean).join(", "), 150),
      school: cut(e.schoolName, 150),
      year: cut(e.period || [dateText(e.startDate), dateText(e.endDate)].filter(Boolean).join(" – "), 30),
      score: "",
    })),
    projects: (p.projects ?? []).slice(0, 15).map((pr) => ({ name: cut(pr.title || pr.name, 120), description: cut(pr.description, 600), tech: "" })).filter((pr) => pr.name),
    certifications: (p.certifications ?? []).map((c) => cut([c.title, c.issuedBy].filter(Boolean).join(" – "), 200)).filter(Boolean).slice(0, 30),
    currentCtc: "",
    expectedCtc: "",
    noticePeriod: "",
  };
}

export async function importFromLinkedin(input: string): Promise<Result> {
  const url = linkedinProfileUrl(input);
  if (!url) return { ok: false, error: "Paste your LinkedIn profile link, like https://www.linkedin.com/in/your-name" };
  if (!apifyConfigured()) return { ok: false, error: "LinkedIn import isn't available right now. Upload your resume PDF instead." };
  try {
    const items = await runActorWithFailover(LINKEDIN_ACTOR, { queries: [url] });
    const profile = items[0] as LinkedinProfile | undefined;
    if (!profile || (!profile.firstName && !profile.headline && !profile.experience?.length)) {
      return { ok: false, error: "We couldn't read that LinkedIn profile. Check it's public, or upload your LinkedIn PDF (Profile → More → Save to PDF)." };
    }
    return { ok: true, data: mapLinkedin(profile, url) };
  } catch (err) {
    console.error("[linkedin import]", err);
    return { ok: false, error: "LinkedIn import failed. Try again, or upload your LinkedIn PDF (Profile → More → Save to PDF)." };
  }
}

// ---------- merge into the existing profile ----------

/** Imported values win where present; what the user already had fills the gaps. Skills are combined. */
export function mergeImported(current: Profile, d: ParsedResume): ProfileInput {
  const pick = (a: string, b: string) => (a?.trim() ? a.trim() : b);
  return {
    name: pick(d.name, current.name),
    headline: pick(d.headline, current.headline),
    phone: pick(d.phone, current.phone),
    location: pick(d.location, current.location),
    linkedin: pick(d.linkedin, current.linkedin),
    website: pick(d.website, current.website),
    summary: pick(d.summary, current.summary),
    yearsExperience: d.yearsExperience || current.yearsExperience,
    skills: [...new Set([...d.skills, ...current.skills])].slice(0, 80),
    certifications: d.certifications.length ? d.certifications : current.certifications,
    currentCtc: pick(d.currentCtc, current.currentCtc ?? ""),
    expectedCtc: pick(d.expectedCtc, current.expectedCtc ?? ""),
    noticePeriod: pick(d.noticePeriod, current.noticePeriod ?? ""),
    experience: d.experience.length ? d.experience : current.experience,
    education: d.education.length ? d.education : current.education,
    projects: d.projects.length ? d.projects : current.projects,
  };
}
