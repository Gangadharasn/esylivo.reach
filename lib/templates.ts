import { firstName } from "@/lib/extract";
import { listJoin } from "@/lib/tailor";

export const DEFAULT_SUBJECT = "Application for {job_title} — {my_name}";

// Built from the job description: company, role, where it was posted and the skills it asks for.
export const DEFAULT_BODY = `Hi {poster_first_name},

I'm interested in the {job_title} role{at_company}{found_on}, and I'd love to be considered.

I'm a {my_headline}{my_experience}. The role asks for {matched_skills}, and that is exactly what I work with day to day. I've attached a resume tailored to this job description.

I'd be glad to share more or set up a quick call at your convenience.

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
};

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
  };
  return template
    .replace(/\{(\w+)\}/g, (match, key: string) => values[key.toLowerCase()] ?? match)
    .replace(/the open position opening/g, "the open position")
    .replace(/ role role/g, " role")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
