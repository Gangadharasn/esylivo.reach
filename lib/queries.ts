import { careerStage, courseKeywords, stageKeyword } from "@/lib/career";
import { splitList } from "@/lib/profile";

const MAX_KEYWORDS = 5;

type Source = {
  jobKeywords: string;
  headline: string;
  skills: string;
  careerStage?: string;
  /** JSON lists from the profile (lib/profile.ts); only the first entry of each is used. */
  education?: string;
  experience?: string;
};

function first<T>(json: string | undefined): T | undefined {
  try {
    const list = JSON.parse(json || "[]");
    return Array.isArray(list) ? list[0] : undefined;
  } catch {
    return undefined;
  }
}

/** The user's course, e.g. "B.Tech Computer Science" (latest education entry). */
export function profileCourse(user: Pick<Source, "education">) {
  return (first<{ degree?: string }>(user.education)?.degree ?? "").trim();
}

/**
 * Keywords built from the profile, for when the user hasn't typed any:
 * - Students and freshers: roles their course leads to, then their headline and top skills.
 * - Experienced: their headline, latest job title, then top skills.
 */
export function profileKeywords(user: Source) {
  const skills = splitList(user.skills);
  const stage = careerStage(user.careerStage);
  const skillPairs = [skills.slice(0, 2).join(" "), skills.slice(2, 4).join(" ")];
  const base =
    stage === "EXPERIENCED"
      ? [user.headline.trim(), (first<{ role?: string }>(user.experience)?.role ?? "").trim(), ...skillPairs]
      : [...courseKeywords(profileCourse(user)), user.headline.trim(), skills.slice(0, 2).join(" ")];
  return base.filter((q) => q.trim().length > 1);
}

/** True when the search uses keywords from the profile because the user hasn't set any. */
export function usingProfileKeywords(user: Pick<Source, "jobKeywords">) {
  return !splitList(user.jobKeywords).length;
}

/**
 * What to search for: the user's own job keywords, or ones built from the profile (above).
 * Students get "internship" and freshers "fresher" added to each one. Each job site phrases
 * these in its own way (lib/sources.ts).
 */
export function searchKeywords(user: Source) {
  const own = splitList(user.jobKeywords);
  const base = own.length ? own : profileKeywords(user);
  const stage = careerStage(user.careerStage);
  // Case-insensitive de-duplication: "Software Developer" from the headline and the course.
  const seen = new Set<string>();
  return base
    .map((k) => stageKeyword(k, stage))
    .filter((k) => !seen.has(k.toLowerCase()) && seen.add(k.toLowerCase()))
    .slice(0, MAX_KEYWORDS);
}
