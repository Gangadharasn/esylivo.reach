import { describe, expect, it } from "vitest";

import sample from "../samples/internshala.sample.json";
import { cacheKey } from "@/lib/search-cache";
import { internshalaPosition, parseSources, SOURCES } from "@/lib/sources";

// Sample is the example row from the crawloop/internshala-scraper documentation.
describe("Internshala source", () => {
  it("parses a listing into a job row", () => {
    const [post] = SOURCES.INTERNSHALA.parse(sample, ["Python", "SQL"]);
    expect(post.externalId).toBe("internshala:3247413");
    expect(post.company).toBe("Deep Life Savers");
    expect(post.salary).toBe("₹ 50,000 - 60,000 /month · 2 Months");
    expect(post.applyUrl).toContain("internshala.com/internship/detail/");
    expect(post.experience).toBe("");
    expect(post.matchScore).toBeGreaterThan(0);
  });

  it("searches internships, fresher jobs or jobs by stage, with the plain role", () => {
    const prefs = { keywords: ["react developer internship"], location: "", postedLimit: "week", perKeyword: 10, jobsOnly: false };
    expect(SOURCES.INTERNSHALA.input({ ...prefs, stage: "STUDENT" })).toMatchObject({ listingType: "internships", position: "react developer" });
    expect(SOURCES.INTERNSHALA.input({ ...prefs, stage: "FRESHER" })).toMatchObject({ listingType: "fresher_jobs" });
    expect(SOURCES.INTERNSHALA.input(prefs)).toMatchObject({ listingType: "jobs" });
    expect(internshalaPosition("python fresher")).toBe("python");
  });

  it("keeps cached results apart per stage, and other sites' keys unchanged", () => {
    const p = { location: "", postedLimit: "week", jobsOnly: false };
    expect(cacheKey("INTERNSHALA", "python", { ...p, stage: "STUDENT" })).not.toBe(cacheKey("INTERNSHALA", "python", { ...p, stage: "FRESHER" }));
    expect(cacheKey("NAUKRI", "python", { ...p, stage: "STUDENT" })).toBe(cacheKey("NAUKRI", "python", p));
  });

  it("is off for existing users (not in the default site list)", () => {
    expect(parseSources("LINKEDIN,NAUKRI,INDEED,FOUNDIT")).not.toContain("INTERNSHALA");
  });
});
