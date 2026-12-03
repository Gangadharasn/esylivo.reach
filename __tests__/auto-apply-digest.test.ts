import { describe, expect, it } from "vitest";

import { autoApplyDigest } from "@/lib/outreach";

const post = (over: Record<string, unknown> = {}) => ({
  jobTitle: "React Developer",
  company: "Acme",
  authorName: "",
  location: "Bengaluru",
  matchScore: 82,
  emails: "hr@acme.com,jobs@acme.com",
  source: "NAUKRI",
  url: "https://naukri.com/job/1",
  applyUrl: "",
  ...over,
});

describe("autoApplyDigest", () => {
  it("lists every job applied to, with match, recruiter and link", () => {
    const { subject, text } = autoApplyDigest({ name: "Ravi Kumar" }, [post(), post({ jobTitle: "Node Developer", company: "Beta", emails: "a@beta.io", url: "https://x/2" })]);
    expect(subject).toBe("Applied to 2 jobs for you: React Developer at Acme, Node Developer at Beta");
    expect(text).toContain("Hi Ravi,");
    expect(text).toContain("1. React Developer, Acme, Bengaluru");
    expect(text).toContain("Match 82% · Sent to hr@acme.com · Found on Naukri");
    expect(text).toContain("2. Node Developer, Beta, Bengaluru");
    expect(text).toContain("/applications");
  });

  it("shortens the subject for many jobs", () => {
    const { subject } = autoApplyDigest({ name: "A" }, [post(), post(), post(), post()]);
    expect(subject).toMatch(/^Applied to 4 jobs for you: .* and 2 more$/);
  });
});
