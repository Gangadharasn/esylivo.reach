import { firstName } from "@/lib/extract";
import { listJoin } from "@/lib/tailor";

export const DEFAULT_SUBJECT = "Application for {job_title} — {my_name}";

// Built from the job description: company, role, where it was posted and the skills it asks for.
export const DEFAULT_BODY = `Hi {poster_first_name},

I'm interested in the {job_title} role{at_company}{found_on}, and I'd love to be considered.

A quick summary of my profile:
{profile_points}

I've attached a resume tailored to this job description. I'd be glad to share more or set up a quick call at your convenience.

Thanks and regards,
{my_name}
{my_phone}
{my_linkedin}`;

export const EMAIL_VARIABLES = [
  "{poster_name}",
  "{poster_first_name}",
  "{job_title}",
  "{matched_skills}",
  "{company}",
  "{at_company}",
  "{found_on}",
  "{job_location}",
  "{experience_required}",
  "{my_experience}",
  "{profile_points}",
  "{current_ctc}",
  "{expected_ctc}",
  "{notice_period}",
  "{my_name}",
  "{my_headline}",
  "{my_phone}",
  "{my_email}",
  "{my_linkedin}",
];

export type EmailContext = {
  posterName: string;
  jobTitle: string;
  matchedSkills: string[];
  myName: string;
  myHeadline: string;
  myPhone: string;
  myEmail: string;
  myLinkedin: string;
  mySkills: string[];
  company?: string;
  /** LINKEDIN, NAUKRI, INDEED, FOUNDIT */
  source?: string;
  jobLocation?: string;
  experienceRequired?: string;
  myYears?: number;
  myLocation?: string;
  currentCtc?: string;
  expectedCtc?: string;
  noticePeriod?: string;
};

/**
 * The point-wise summary for recruiters: role and experience, the skills this job asks for
 * (then the user's other top skills), CTC, notice period and location. Empty lines are left out.
 */
export function profilePoints(ctx: EmailContext) {
  const skills = [...new Set([...ctx.matchedSkills, ...ctx.mySkills])].slice(0, 6);
  const points: [string, string | undefined][] = [
    ["Experience", ctx.myYears ? `${ctx.myYears}+ years${ctx.myHeadline ? ` as ${ctx.myHeadline}` : ""}` : ctx.myHeadline],
    ["Key skills", skills.join(", ")],
    ["Current CTC", ctx.currentCtc],
    ["Expected CTC", ctx.expectedCtc],
    ["Notice period", ctx.noticePeriod],
    ["Current location", ctx.myLocation],
  ];
  return points
    .filter(([, v]) => v?.trim())
    .map(([label, v]) => `• ${label}: ${v!.trim()}`)
    .join("\n");
}

const SITE_NAMES: Record<string, string> = { NAUKRI: "Naukri", INDEED: "Indeed", FOUNDIT: "Foundit" };

export function renderEmail(template: string, ctx: EmailContext) {
  const values: Record<string, string> = {
    poster_name: ctx.posterName || "there",
    poster_first_name: firstName(ctx.posterName) || "there",
    job_title: ctx.jobTitle || "open position",
    matched_skills: listJoin((ctx.matchedSkills.length ? ctx.matchedSkills : ctx.mySkills).slice(0, 5)) || "my field",
    my_name: ctx.myName,
    my_headline: ctx.myHeadline || "professional",
    my_phone: ctx.myPhone,
    my_email: ctx.myEmail,
    my_linkedin: ctx.myLinkedin,
    company: ctx.company || "your company",
    at_company: ctx.company ? ` at ${ctx.company}` : "",
    // LinkedIn rows are posts by a person; job-board rows are listings.
    found_on: !ctx.source || ctx.source === "LINKEDIN" ? " that you posted on LinkedIn" : ` listed on ${SITE_NAMES[ctx.source] ?? ctx.source}`,
    job_location: ctx.jobLocation ?? "",
    experience_required: ctx.experienceRequired ?? "",
    my_experience: ctx.myYears ? ` with ${ctx.myYears}+ years of experience` : "",
    profile_points: profilePoints(ctx),
    current_ctc: ctx.currentCtc ?? "",
    expected_ctc: ctx.expectedCtc ?? "",
    notice_period: ctx.noticePeriod ?? "",
  };
  return template
    .replace(/\{(\w+)\}/g, (match, key: string) => values[key.toLowerCase()] ?? match)
    .replace(/the open position opening/g, "the open position")
    .replace(/ role role/g, " role")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
