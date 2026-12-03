import { careerStage, stageKeyword } from "@/lib/career";
import { splitList } from "@/lib/profile";

const MAX_KEYWORDS = 5;

type Source = { jobKeywords: string; headline: string; skills: string; careerStage?: string };

/**
 * What to search for: the user's own job keywords, or ones built from the profile
 * headline and top skills. Students get "internship" and freshers "fresher" added to
 * each one. Each job site phrases these in its own way (lib/sources.ts).
 */
export function searchKeywords(user: Source) {
  let base = splitList(user.jobKeywords);
  if (!base.length) {
    const skills = splitList(user.skills);
    base = [user.headline.trim(), skills.slice(0, 2).join(" "), skills.slice(2, 4).join(" ")].filter((q) => q.trim().length > 1);
  }
  const stage = careerStage(user.careerStage);
  return [...new Set(base.map((k) => stageKeyword(k, stage)))].slice(0, MAX_KEYWORDS);
}
