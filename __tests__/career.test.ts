import { describe, expect, it } from "vitest";

import { careerStage, fitsStage, minYearsRequired, stageKeyword } from "@/lib/career";
import { searchKeywords } from "@/lib/queries";
import { defaultSummary } from "@/lib/tailor";
import { profilePoints, type EmailContext } from "@/lib/templates";

describe("career stage", () => {
  it("treats missing or unknown values as EXPERIENCED (existing accounts)", () => {
    expect(careerStage(undefined)).toBe("EXPERIENCED");
    expect(careerStage("")).toBe("EXPERIENCED");
    expect(careerStage("STUDENT")).toBe("STUDENT");
  });

  it("adds internship / fresher to keywords, only when missing", () => {
    expect(stageKeyword("react developer", "STUDENT")).toBe("react developer internship");
    expect(stageKeyword("web development intern", "STUDENT")).toBe("web development intern");
    expect(stageKeyword("react developer", "FRESHER")).toBe("react developer fresher");
    expect(stageKeyword("graduate trainee", "FRESHER")).toBe("graduate trainee");
    expect(stageKeyword("react developer", "EXPERIENCED")).toBe("react developer");
  });

  it("leaves experienced users' keywords exactly as before", () => {
    const u = { jobKeywords: "react developer\nnode developer", headline: "", skills: "" };
    expect(searchKeywords(u)).toEqual(["react developer", "node developer"]);
    expect(searchKeywords({ ...u, careerStage: "EXPERIENCED" })).toEqual(["react developer", "node developer"]);
    expect(searchKeywords({ ...u, careerStage: "STUDENT" })).toEqual(["react developer internship", "node developer internship"]);
  });

  it("reads the experience a listing asks for", () => {
    expect(minYearsRequired("3-6 Yrs")).toBe(3);
    expect(minYearsRequired("0 - 1 years")).toBe(0);
    expect(minYearsRequired("2+ years")).toBe(2);
    expect(minYearsRequired("Fresher")).toBe(0);
    expect(minYearsRequired("", "We need minimum 4 years of experience in React")).toBe(4);
    expect(minYearsRequired("", "Great team, flexible hours")).toBeNull();
  });

  it("hides jobs needing too much experience for students and freshers only", () => {
    const senior = { experience: "3-5 Yrs", content: "" };
    const junior = { experience: "1-3 Yrs", content: "" };
    const unknown = { experience: "", content: "Join us" };
    expect(fitsStage(senior, "EXPERIENCED")).toBe(true);
    expect(fitsStage(senior, "FRESHER")).toBe(false);
    expect(fitsStage(junior, "FRESHER")).toBe(true);
    expect(fitsStage(junior, "STUDENT")).toBe(false);
    expect(fitsStage(unknown, "STUDENT")).toBe(true);
  });
});

const base: EmailContext = {
  posterName: "Priya",
  jobTitle: "React Intern",
  matchedSkills: ["React"],
  myName: "Ravi",
  myHeadline: "Frontend developer",
  myPhone: "",
  myEmail: "",
  myLinkedin: "",
  mySkills: ["React", "JavaScript"],
  myLocation: "Pune",
  currentCtc: "5 LPA",
  noticePeriod: "30 days",
  study: "B.Tech Computer Science at XYZ College",
  gradYear: "2027",
};

describe("email points per stage", () => {
  it("student: says I'm a student, experience and internship availability; no CTC, no 'final-year'", () => {
    const text = profilePoints({ ...base, careerStage: "STUDENT", myYears: 1, internship: "Web Intern at ABC", availableFrom: "May 2027" });
    expect(text).toContain("• About me: I'm a student, B.Tech Computer Science at XYZ College");
    expect(text).toContain("• Experience: 1+ year, including Web Intern at ABC");
    expect(text).toContain("• Availability: Available for an internship from May 2027");
    expect(text).not.toMatch(/CTC|Notice|final/i);
  });

  it("fresher: joins immediately, no CTC or notice period", () => {
    const text = profilePoints({ ...base, careerStage: "FRESHER" });
    expect(text).toContain("• About me: Fresher, B.Tech Computer Science at XYZ College (2027)");
    expect(text).toContain("• Availability: Can join immediately");
    expect(text).not.toMatch(/CTC|Notice/);
  });

  it("experienced: unchanged", () => {
    const text = profilePoints({ ...base, myYears: 4 });
    expect(text).toContain("• Experience: 4+ years as Frontend developer");
    expect(text).toContain("• Current CTC: 5 LPA");
    expect(text).not.toContain("About me");
  });
});

describe("resume summary per stage", () => {
  const profile = {
    name: "Ravi", email: "", headline: "", phone: "", location: "", linkedin: "", website: "", summary: "",
    yearsExperience: 0, skills: ["React"], experience: [], projects: [], certifications: [],
    education: [{ degree: "B.Tech CSE", school: "XYZ College", year: "2027", score: "8.5" }],
  };
  it("student summary offers internship availability", () => {
    expect(defaultSummary({ ...profile, careerStage: "STUDENT", availableFrom: "May 2027" }, "React Developer", ["React"])).toBe(
      "Student (B.Tech CSE, XYZ College) skilled in React. Available for a React Developer internship from May 2027.",
    );
  });
});

describe("job level and stage filters", () => {
  it("stores years asked for and whether it's an internship", async () => {
    const { jobLevel } = await import("@/lib/career");
    expect(jobLevel({ jobTitle: "Senior React Developer", experience: "4-7 Yrs", content: "" })).toEqual({ minYears: 4, internship: false });
    expect(jobLevel({ jobTitle: "React Intern", experience: "", content: "Paid internship" })).toEqual({ minYears: null, internship: true });
    expect(jobLevel({ jobTitle: "International Sales Manager", experience: "", content: "" }).internship).toBe(false);
    expect(jobLevel({ jobTitle: "Data Analytics", experience: "", content: "", internship: true }).internship).toBe(true);
  });

  it("builds the right filter per stage", async () => {
    const { jobWhereForStage } = await import("@/lib/career");
    expect(JSON.stringify(jobWhereForStage("STUDENT"))).toContain('"lte":0');
    expect(JSON.stringify(jobWhereForStage("FRESHER"))).toContain('"lte":1');
    expect(JSON.stringify(jobWhereForStage("EXPERIENCED"))).toContain('"internship":false');
    expect(JSON.stringify(jobWhereForStage(undefined))).toContain('"internship":false');
  });
});

describe("keywords without the user typing any", () => {
  it("turns a course into roles", async () => {
    const { courseKeywords } = await import("@/lib/career");
    expect(courseKeywords("B.Tech in Computer Science Engineering")).toEqual(["software developer", "web developer"]);
    expect(courseKeywords("BCA")).toEqual(["software developer", "web developer"]);
    expect(courseKeywords("B.E. Mechanical")).toEqual(["mechanical engineer", "design engineer"]);
    expect(courseKeywords("B.Com")).toEqual(["accounts", "finance"]);
    expect(courseKeywords("B.Sc (Hons) in Chemistry")).toEqual(["chemistry"]);
    expect(courseKeywords("")).toEqual([]);
  });

  const education = JSON.stringify([{ degree: "B.Tech Computer Science", school: "XYZ", year: "2027", score: "" }]);
  const experience = JSON.stringify([{ role: "Backend Engineer", company: "Acme", start: "", end: "", bullets: [] }]);

  it("student: searches internships for the course, no skills needed", () => {
    expect(searchKeywords({ jobKeywords: "", headline: "", skills: "", careerStage: "STUDENT", education })).toEqual([
      "software developer internship",
      "web developer internship",
    ]);
  });

  it("fresher: course roles plus top skills", () => {
    expect(searchKeywords({ jobKeywords: "", headline: "", skills: "React, Node", careerStage: "FRESHER", education })).toEqual([
      "software developer fresher",
      "web developer fresher",
      "React Node fresher",
    ]);
  });

  it("experienced: headline, latest job title, then skills", () => {
    expect(searchKeywords({ jobKeywords: "", headline: "Senior Engineer", skills: "Go, Kafka, AWS", careerStage: "EXPERIENCED", experience })).toEqual([
      "Senior Engineer",
      "Backend Engineer",
      "Go Kafka",
      "AWS",
    ]);
  });

  it("the user's own keywords always win", () => {
    expect(searchKeywords({ jobKeywords: "data analyst", headline: "", skills: "", careerStage: "STUDENT", education })).toEqual(["data analyst internship"]);
  });
});

describe("profile gaps per stage", () => {
  it("students need a course, not skills", async () => {
    const { profileGaps } = await import("@/lib/profile");
    const p = { name: "A", email: "", headline: "Student", phone: "1", location: "", linkedin: "", website: "", summary: "", yearsExperience: 0, skills: [], experience: [], projects: [{ name: "X", description: "", tech: "" }], certifications: [], education: [] };
    expect(profileGaps({ ...p, careerStage: "STUDENT" })).toEqual(["course"]);
    expect(profileGaps({ ...p, careerStage: "STUDENT", education: [{ degree: "BCA", school: "", year: "", score: "" }] })).toEqual([]);
    expect(profileGaps({ ...p, careerStage: "EXPERIENCED" })).toContain("skills");
  });
});
