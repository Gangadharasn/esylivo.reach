import { describe, expect, it } from "vitest";

import { linkedinProfileUrl, mapLinkedin, mergeImported } from "@/lib/profile-import";
import { DEFAULT_BODY, profilePoints, renderEmail, type EmailContext } from "@/lib/templates";
import { profileSchema } from "@/lib/validators";

const ctx: EmailContext = {
  posterName: "Priya Sharma",
  jobTitle: "Senior React Developer",
  matchedSkills: ["React", "TypeScript"],
  company: "TechCorp",
  source: "NAUKRI",
  myName: "Arjun Mehta",
  myHeadline: "Full Stack Developer",
  myPhone: "+91 98450 12345",
  myEmail: "arjun@example.com",
  myLinkedin: "",
  mySkills: ["React", "Node.js", "AWS"],
  myYears: 5,
  myLocation: "Bengaluru",
  currentCtc: "12 LPA",
  expectedCtc: "18 LPA",
  noticePeriod: "30 days",
};

describe("point-wise application email", () => {
  it("lists experience, skills, CTC, notice and location as bullets", () => {
    const points = profilePoints(ctx).split("\n");
    expect(points).toEqual([
      "• Experience: 5+ years as Full Stack Developer",
      "• Key skills: React, TypeScript, Node.js, AWS",
      "• Current CTC: 12 LPA",
      "• Expected CTC: 18 LPA",
      "• Notice period: 30 days",
      "• Current location: Bengaluru",
    ]);
  });

  it("leaves out details the user hasn't filled in", () => {
    const points = profilePoints({ ...ctx, currentCtc: "", expectedCtc: "", noticePeriod: "" });
    expect(points).not.toMatch(/CTC|Notice/);
    expect(points).toContain("• Key skills:");
  });

  it("puts the points in the default email", () => {
    const body = renderEmail(DEFAULT_BODY, ctx);
    expect(body).toContain("Hi Priya,");
    expect(body).toContain("Senior React Developer role at TechCorp listed on Naukri");
    expect(body).toContain("• Expected CTC: 18 LPA");
    expect(body).not.toContain("{");
  });
});

describe("LinkedIn import", () => {
  it("accepts profile links in any common form", () => {
    expect(linkedinProfileUrl("linkedin.com/in/arjun-mehta-dev/")).toBe("https://www.linkedin.com/in/arjun-mehta-dev");
    expect(linkedinProfileUrl("https://in.linkedin.com/in/arjun?utm=x")).toBe("https://www.linkedin.com/in/arjun");
    expect(linkedinProfileUrl("https://linkedin.com/company/acme")).toBeNull();
  });

  it("maps the scraper's profile into a valid profile", () => {
    const parsed = mapLinkedin(
      {
        firstName: "Arjun",
        lastName: "Mehta",
        headline: "Full Stack Developer at Finbridge",
        about: "I build web apps.",
        location: { linkedinText: "Bengaluru, Karnataka, India" },
        experience: [
          { position: "Senior Software Engineer", companyName: "Finbridge", description: "• Led a team of 4\n• Cut API latency by 40%", startDate: { month: "Apr", year: 2023, text: "Apr 2023" }, endDate: { text: "Present" } },
          { position: "Software Engineer", companyName: "Brightline", startDate: { text: "Jul 2020", year: 2020 }, endDate: { text: "Mar 2023", year: 2023 } },
        ],
        education: [{ schoolName: "RV College of Engineering", degree: "B.E.", fieldOfStudy: "Computer Science", period: "2016 - 2020" }],
        skills: [{ name: "React" }, { name: "node.js" }, "TypeScript"],
        certifications: [{ title: "AWS Developer", issuedBy: "Amazon" }],
      },
      "https://www.linkedin.com/in/arjun",
    );
    expect(parsed.name).toBe("Arjun Mehta");
    expect(parsed.experience[0]).toMatchObject({ role: "Senior Software Engineer", company: "Finbridge", start: "Apr 2023", end: "Present" });
    expect(parsed.experience[0].bullets).toEqual(["Led a team of 4", "Cut API latency by 40%"]);
    expect(parsed.education[0]).toMatchObject({ degree: "B.E., Computer Science", year: "2016 - 2020" });
    expect(parsed.skills).toEqual(expect.arrayContaining(["React", "Node.js", "TypeScript"]));
    expect(parsed.yearsExperience).toBeGreaterThanOrEqual(5);

    const merged = mergeImported(
      { name: "esylivo", email: "x@y.z", headline: "", phone: "+91 90000 00000", location: "", linkedin: "", website: "", summary: "", yearsExperience: 0, skills: ["Docker"], experience: [], education: [], projects: [], certifications: [] },
      parsed,
    );
    expect(merged.name).toBe("Arjun Mehta");
    expect(merged.phone).toBe("+91 90000 00000"); // kept: LinkedIn has no phone
    expect(merged.skills).toEqual(expect.arrayContaining(["Docker", "React"]));
    expect(profileSchema.safeParse(merged).success).toBe(true);
  });
});
