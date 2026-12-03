// Career stage: who the user is, which changes what we search for, which jobs we keep,
// how the resume is ordered and what the application email says.
// EXPERIENCED is the app as it always was, and the default for every existing account.

export const CAREER_STAGES = ["STUDENT", "FRESHER", "EXPERIENCED"] as const;
export type CareerStage = (typeof CAREER_STAGES)[number];

export const STAGE_INFO: Record<CareerStage, { label: string; hint: string }> = {
  STUDENT: { label: "Student", hint: "Still studying. Find internships." },
  FRESHER: { label: "Fresher", hint: "Graduated, 0–1 years. Find entry-level jobs." },
  EXPERIENCED: { label: "Experienced", hint: "Working professional. Find jobs for your skills." },
};

export function careerStage(value: string | null | undefined): CareerStage {
  return (CAREER_STAGES as readonly string[]).includes(value ?? "") ? (value as CareerStage) : "EXPERIENCED";
}

// A keyword that already says what kind of role it is is left as it is.
const INTERN_WORDS = /\b(intern|interns|internship|internships|trainee|apprentice)\b/i;
const FRESHER_WORDS = /\b(fresher|freshers|entry[ -]level|graduate|graduates|trainee|junior|0-1|campus)\b/i;

/** Adds "internship" or "fresher" to each search keyword, so the job sites return the right level. */
export function stageKeyword(keyword: string, stage: CareerStage) {
  const k = keyword.trim();
  if (!k || stage === "EXPERIENCED") return k;
  if (stage === "STUDENT") return INTERN_WORDS.test(k) ? k : `${k} internship`;
  return FRESHER_WORDS.test(k) || INTERN_WORDS.test(k) ? k : `${k} fresher`;
}

/**
 * The fewest years of experience a listing asks for, or null when it doesn't say.
 * Reads the listing's own experience field ("3-5 Yrs", "2+ years", "Fresher") first, then
 * phrases in the description like "minimum 3 years of experience".
 */
export function minYearsRequired(experience: string, content = ""): number | null {
  const field = experience.toLowerCase();
  if (/fresher|no experience|entry[ -]level/.test(field)) return 0;
  const range = field.match(/(\d{1,2})(?:\.\d)?\s*(?:-|–|to)\s*\d{1,2}/);
  if (range) return Number(range[1]);
  const single = field.match(/(\d{1,2})\s*\+?\s*(?:yrs?|years?)/);
  if (single) return Number(single[1]);

  const text = content.toLowerCase().slice(0, 6000);
  const phrase = text.match(
    /(?:minimum|min\.?|at least|atleast)?\s*(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?(?:yrs?|years?)(?:'|’)?\s*(?:of\s+)?(?:relevant\s+|professional\s+|hands[- ]on\s+|industry\s+|work\s+)?experience/,
  );
  return phrase ? Number(phrase[1]) : null;
}

// "Intern", "Internship", "Summer Intern"; not "International" or "Internal".
const INTERNSHIP_TITLE = /\b(intern|interns|internship|internships)\b/i;

/** What's stored on each job so lists can filter by stage: years asked for, and internship or not. */
export function jobLevel(post: { jobTitle: string; experience: string; content: string; internship?: boolean }) {
  return {
    minYears: minYearsRequired(post.experience, post.content),
    internship: post.internship ?? INTERNSHIP_TITLE.test(post.jobTitle),
  };
}

/**
 * Prisma filter for the jobs a stage should see (combine with AND):
 * students hide jobs asking 1+ years, freshers 2+ years, experienced users hide internships.
 * A job saved before these fields existed has neither, and counts as "doesn't say".
 */
export function jobWhereForStage(stage: string | null | undefined) {
  const s = careerStage(stage);
  if (s === "EXPERIENCED") {
    return { OR: [{ internship: { isSet: false } }, { internship: null }, { internship: false }] };
  }
  return { OR: [{ minYears: { isSet: false } }, { minYears: null }, { minYears: { lte: MAX_YEARS[s] ?? 0 } }] };
}

/** Most years a listing may ask for and still be shown, per stage (null = no limit). */
const MAX_YEARS: Record<CareerStage, number | null> = { STUDENT: 0, FRESHER: 1, EXPERIENCED: null };

/** False for listings that need clearly more experience than a student or fresher has. */
export function fitsStage(post: { experience: string; content: string }, stage: CareerStage) {
  const max = MAX_YEARS[stage];
  if (max === null) return true;
  const min = minYearsRequired(post.experience, post.content);
  return min === null || min <= max;
}
