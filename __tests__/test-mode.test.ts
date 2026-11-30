import { beforeEach, describe, expect, it, vi } from "vitest";

// Capture every email instead of sending it, and keep the database in memory.
const sent: { to: string; subject: string; text: string; attachments?: unknown[] }[] = [];
const created: Record<string, unknown>[] = [];
const postUpdates: unknown[] = [];

vi.mock("@/lib/google", () => ({
  sendWithGmail: vi.fn(async (_token: string, mail: (typeof sent)[number]) => void sent.push(mail)),
  GmailError: class extends Error {},
}));
vi.mock("@/lib/resume-pdf", () => ({ resumePdf: async () => Buffer.from("%PDF"), resumeFileName: () => "Resume.pdf" }));
vi.mock("@/lib/ai", () => ({ aiEnabled: () => false, aiSummary: async () => null, aiEmail: async () => null }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    application: {
      count: async () => 0,
      findFirst: async () => null,
      create: async ({ data }: { data: Record<string, unknown> }) => void created.push(data),
    },
    jobPost: { update: async (args: unknown) => void postUpdates.push(args) },
    $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
  },
}));

const { sendApplication } = await import("@/lib/outreach");

const baseUser = {
  id: "u1",
  name: "Arjun Mehta",
  email: "esylivo@gmail.com",
  googleId: "g-1",
  testMode: true,
  gmailRefreshToken: "enc-token",
  gmailEmail: "esylivo@gmail.com",
  smtpHost: "",
  smtpUser: "",
  smtpPass: "",
  smtpPort: 587,
  fromName: "",
  emailSubject: "",
  emailBody: "",
  dailyLimit: 25,
  resumeTemplate: "modern",
  headline: "Full Stack Developer",
  phone: "",
  location: "",
  linkedin: "",
  website: "",
  summary: "",
  yearsExperience: 5,
  skills: "React, Node.js",
  experience: "[]",
  education: "[]",
  projects: "[]",
  certifications: "",
} as unknown as Parameters<typeof sendApplication>[0];

const post = {
  id: "p1",
  status: "NEW",
  source: "NAUKRI",
  emails: "recruiter@company.example",
  jobTitle: "React Developer",
  company: "Company",
  authorName: "Company",
  location: "Bengaluru",
  experience: "3-5 Yrs",
  matchedSkills: "React",
  content: "React developer needed",
} as unknown as Parameters<typeof sendApplication>[1];

describe("admin test mode", () => {
  beforeEach(() => {
    sent.length = 0;
    created.length = 0;
    postUpdates.length = 0;
  });

  it("sends an admin's application to the admin, never the recruiter, and leaves the job unapplied", async () => {
    const r = await sendApplication(baseUser, post);
    expect(r.ok).toBe(true);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("esylivo@gmail.com");
    expect(sent[0].subject).toContain("[TEST → recruiter@company.example]");
    expect(sent[0].text).toContain("NOT sent to recruiter@company.example");
    expect(sent[0].attachments).toHaveLength(1);
    expect(created[0]).toMatchObject({ test: true, toEmail: "recruiter@company.example" });
    expect(postUpdates).toHaveLength(0);
  });

  it("ignores the flag for a non-admin, who emails the recruiter as normal", async () => {
    const r = await sendApplication({ ...baseUser, email: "someone@gmail.com", gmailEmail: "someone@gmail.com" }, post);
    expect(r.ok).toBe(true);
    expect(sent[0].to).toBe("recruiter@company.example");
    expect(created[0]).not.toHaveProperty("test", true);
  });

  it("ignores the flag for the admin email if it never signed in with Google", async () => {
    await sendApplication({ ...baseUser, googleId: null } as typeof baseUser, post);
    expect(sent[0].to).toBe("recruiter@company.example");
  });
});
