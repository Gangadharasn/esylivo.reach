import "server-only";

import nodemailer from "nodemailer";

import { isAdmin } from "@/lib/admin";
import { aiEmail, aiEnabled, aiSummary } from "@/lib/ai";
import { jobWhereForStage } from "@/lib/career";
import { decrypt } from "@/lib/crypto";
import { sendEmail } from "@/lib/email";
import { GmailError, sendWithGmail, type MailInput } from "@/lib/google";
import { prisma } from "@/lib/prisma";
import { toProfile, type Profile } from "@/lib/profile";
import { resumeFileName, resumePdf } from "@/lib/resume-pdf";
import { sourceLabel } from "@/lib/sources";
import { tailorResume } from "@/lib/tailor";
import { DEFAULT_BODY, DEFAULT_SUBJECT, profilePoints, renderEmail } from "@/lib/templates";
import { appUrl } from "@/lib/utils";

type User = NonNullable<Awaited<ReturnType<typeof prisma.user.findUnique>>>;
type Post = NonNullable<Awaited<ReturnType<typeof prisma.jobPost.findUnique>>>;

// The same recruiter is not emailed again within this many days.
export const RECONTACT_DAYS = 30;

/** True when the user can send: Gmail connected (preferred), or SMTP settings saved. */
export function smtpReady(user: User) {
  return Boolean(user.gmailRefreshToken || (user.smtpHost && user.smtpUser && user.smtpPass));
}

/** The address applications are sent from. */
export function senderAddress(user: User) {
  return user.gmailRefreshToken ? user.gmailEmail : user.smtpUser;
}

/** Sends one email from the user's own mailbox: the Gmail API when connected, otherwise SMTP. */
export async function deliver(user: User, mail: Omit<MailInput, "fromName" | "fromEmail" | "replyTo">) {
  const from = senderAddress(user);
  const full: MailInput = { ...mail, fromName: user.fromName || user.name, fromEmail: from, replyTo: user.email !== from ? user.email : undefined };
  if (user.gmailRefreshToken) return sendWithGmail(user.gmailRefreshToken, full);
  await nodemailer
    .createTransport({
      host: user.smtpHost,
      port: user.smtpPort,
      secure: user.smtpPort === 465,
      auth: { user: user.smtpUser, pass: decrypt(user.smtpPass) },
    })
    .sendMail({
      from: { name: full.fromName, address: full.fromEmail },
      replyTo: full.replyTo,
      to: full.to,
      subject: full.subject,
      text: full.text,
      attachments: full.attachments,
    });
}

function profileText(p: Profile) {
  return [
    `${p.name}, ${p.headline}, ${p.yearsExperience} years`,
    `Skills: ${p.skills.join(", ")}`,
    p.summary,
    ...p.experience.map((e) => `${e.role} at ${e.company}: ${e.bullets.join("; ")}`),
    ...p.projects.map((pr) => `Project ${pr.name}: ${pr.description} (${pr.tech})`),
    ...p.education.map((e) => `${e.degree}, ${e.school} ${e.year}`),
  ].join("\n");
}

export async function buildResume(
  user: User,
  post: Pick<Post, "content" | "jobTitle">,
  { useAi = true, template = user.resumeTemplate, watermark = false }: { useAi?: boolean; template?: string; watermark?: boolean } = {},
) {
  const profile = toProfile(user);
  const summary = useAi && post.content ? await aiSummary({ profileText: profileText(profile), job: post.content }) : null;
  const resume = tailorResume(profile, post, summary ?? undefined);
  return { resume, pdf: await resumePdf(resume, template, { watermark }), fileName: resumeFileName(profile.name) };
}

/** Everything an email template can use, for one job. Also feeds the live preview in Email setup. */
export function emailContext(user: User, post: Pick<Post, "authorName" | "jobTitle" | "matchedSkills" | "company" | "source" | "location" | "experience">) {
  const profile = toProfile(user);
  return {
    posterName: post.authorName,
    jobTitle: post.jobTitle,
    matchedSkills: post.matchedSkills ? post.matchedSkills.split(",") : [],
    company: post.company || (post.source !== "LINKEDIN" ? post.authorName : ""),
    source: post.source,
    jobLocation: post.location,
    experienceRequired: post.experience,
    myYears: profile.yearsExperience,
    myLocation: profile.location,
    currentCtc: profile.currentCtc,
    expectedCtc: profile.expectedCtc,
    noticePeriod: profile.noticePeriod,
    // Students and freshers: course, college, latest internship and availability.
    careerStage: profile.careerStage,
    study: latestStudy(profile),
    gradYear: profile.education[0]?.year ?? "",
    internship: profile.experience[0] ? [profile.experience[0].role, profile.experience[0].company].filter(Boolean).join(" at ") : "",
    availableFrom: profile.availableFrom,
    myName: profile.name,
    myHeadline: profile.headline,
    myPhone: profile.phone,
    myEmail: profile.email,
    myLinkedin: profile.linkedin,
    mySkills: profile.skills,
  };
}

/** "B.Tech Computer Science at XYZ College" from the first (latest) education entry. */
function latestStudy(p: Profile) {
  const ed = p.education[0];
  return ed ? [ed.degree, ed.school].filter(Boolean).join(" at ") : "";
}

export function draftEmail(user: User, post: Pick<Post, "authorName" | "jobTitle" | "matchedSkills" | "company" | "source" | "location" | "experience">) {
  const ctx = emailContext(user, post);
  return {
    subject: renderEmail(user.emailSubject || DEFAULT_SUBJECT, ctx),
    body: renderEmail(user.emailBody || DEFAULT_BODY, ctx),
  };
}

/**
 * The email to send for a job. A custom template from Settings always wins; otherwise, with
 * AI configured, the AI writes it from the job description; otherwise the built-in template.
 */
export async function composeEmail(user: User, post: Post, { ai = true } = {}) {
  const draft = draftEmail(user, post);
  if (!ai || user.emailBody || !aiEnabled() || !post.content) return { ...draft, ai: false };
  const profile = toProfile(user);
  const signature = [profile.name, profile.phone, profile.linkedin].filter(Boolean).join("\n");
  const body = await aiEmail({
    profileText: profileText(profile),
    job: post.content,
    jobTitle: post.jobTitle,
    company: post.company || post.authorName,
    recipient: post.source === "LINKEDIN" ? post.authorName : "",
    signature,
    points: profilePoints(emailContext(user, post)),
  });
  return body ? { subject: draft.subject, body, ai: true } : { ...draft, ai: false };
}

/** Admin test mode: every application goes to the admin's own inbox instead of the recruiter. */
export function inTestMode(user: User) {
  return user.testMode && isAdmin(user);
}

export async function sentToday(userId: string) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  return prisma.application.count({ where: { userId, status: "SENT", createdAt: { gte: since } } });
}

export type SendResult = { ok: true } | { ok: false; error: string };

/**
 * Emails the tailored resume to the post's recruiter and records the attempt.
 * Enforces the daily limit and skips recruiters already contacted recently.
 */
export async function sendApplication(
  user: User,
  post: Post,
  opts: { to?: string; subject?: string; body?: string; auto?: boolean } = {},
): Promise<SendResult> {
  const to = (opts.to || post.emails.split(",")[0] || "").trim().toLowerCase();
  if (!to) return { ok: false, error: "This post has no email address." };
  if (!smtpReady(user)) return { ok: false, error: "Connect Gmail (or your email) in Settings first." };
  if ((await sentToday(user.id)) >= user.dailyLimit) {
    return { ok: false, error: `Daily limit of ${user.dailyLimit} emails reached. It resets at midnight.` };
  }
  const test = inTestMode(user);
  const since = new Date(Date.now() - RECONTACT_DAYS * 86_400_000);
  // Test sends never reach the recruiter, so they don't count towards the 30-day rule.
  const recent = test
    ? null
    : await prisma.application.findFirst({ where: { userId: user.id, toEmail: to, status: "SENT", test: { not: true }, createdAt: { gte: since } } });
  if (recent) return { ok: false, error: `You already emailed ${to} in the last ${RECONTACT_DAYS} days.` };

  // A body typed in the composer is sent as is; otherwise it's written from the job description.
  // The email and the tailored resume (each may wait on AI) are prepared at the same time.
  const resume = buildResume(user, post);
  resume.catch(() => {}); // handled below; avoids an unhandled rejection while the email is written
  const draft = opts.body?.trim() ? null : await composeEmail(user, post);
  const subject = opts.subject?.trim() || draft?.subject || draftEmail(user, post).subject;
  const body = opts.body?.trim() || draft!.body;

  try {
    // The resume tailored to this job description goes with every application.
    const { pdf, fileName } = await resume;
    const attachments = [{ filename: fileName, content: pdf, contentType: "application/pdf" }];
    if (test) {
      // Exactly what the recruiter would get, but delivered to the admin, with a note on top.
      await deliver(user, {
        to: user.email,
        subject: `[TEST → ${to}] ${subject}`,
        text: `TEST MODE: this application was NOT sent to ${to}.\nIt is exactly what they would have received.\n${"-".repeat(48)}\n\n${body}`,
        attachments,
      });
      // Logged as a test; the job stays "To apply" so it can still be sent for real.
      await prisma.application.create({ data: { userId: user.id, postId: post.id, toEmail: to, subject, body, status: "SENT", auto: Boolean(opts.auto), test: true } });
      return { ok: true };
    }
    await deliver(user, { to, subject, text: body, attachments });
    await prisma.$transaction([
      prisma.application.create({ data: { userId: user.id, postId: post.id, toEmail: to, subject, body, status: "SENT", auto: Boolean(opts.auto) } }),
      prisma.jobPost.update({ where: { id: post.id }, data: { status: "SENT" } }),
    ]);
    return { ok: true };
  } catch (err) {
    const error = friendlySmtpError(err);
    await prisma.$transaction([
      prisma.application.create({
        data: { userId: user.id, postId: post.id, toEmail: to, subject, body, status: "FAILED", error, auto: Boolean(opts.auto), test },
      }),
      prisma.jobPost.update({ where: { id: post.id }, data: { status: test ? post.status : "FAILED" } }),
    ]);
    return { ok: false, error };
  }
}

function friendlySmtpError(err: unknown) {
  // Reconnect/limit problems affect every email, so auto-apply stops; others say "Email failed".
  if (err instanceof GmailError) return err.kind === "other" ? `Email failed: ${err.message}` : err.message;
  const message = err instanceof Error ? err.message : String(err);
  if (/Invalid login|Username and Password not accepted|535/i.test(message)) {
    return "Email login failed. For Gmail, use an App Password (Google Account → Security → App passwords).";
  }
  if (/ECONNREFUSED|ETIMEDOUT|ENOTFOUND/i.test(message)) return "Couldn't reach the email server. Check the SMTP host and port.";
  return `Email failed: ${message.slice(0, 200)}`;
}

/** Sends to every new post that has an email and meets the user's match threshold, up to the daily limit. */
export async function autoSend(user: User, postIds?: string[]) {
  const posts = await prisma.jobPost.findMany({
    where: {
      userId: user.id,
      // Never auto-apply to jobs that don't suit the user's stage.
      AND: [jobWhereForStage(user.careerStage)],
      status: "NEW",
      emails: { not: "" },
      matchScore: { gte: user.minMatch },
      ...(postIds ? { id: { in: postIds } } : {}),
    },
    orderBy: { matchScore: "desc" },
    take: 100,
  });
  const applied: Post[] = [];
  for (const post of posts) {
    if ((await sentToday(user.id)) >= user.dailyLimit) break;
    const result = await sendApplication(user, post, { auto: true });
    if (result.ok) {
      applied.push(post);
    } else if (result.error.startsWith("You already emailed")) {
      await prisma.jobPost.update({ where: { id: post.id }, data: { status: "SKIPPED" } });
    } else if (!result.error.startsWith("Email failed")) {
      break; // login, connection or limit problems will fail for every post
    }
  }
  // Tell the user what was applied to on their behalf (they're often not in the app).
  if (applied.length) await sendAutoApplyDigest(user, applied).catch((err) => console.error("[auto-apply] digest failed for", user.id, err));
  return applied.length;
}

/** Plain-text "I applied to these jobs for you" email, one numbered entry per job. */
export function autoApplyDigest(user: Pick<User, "name">, posts: Pick<Post, "jobTitle" | "company" | "authorName" | "location" | "matchScore" | "emails" | "source" | "url" | "applyUrl">[]) {
  const n = posts.length;
  const first = user.name.split(" ")[0] || "there";
  const titleOf = (p: (typeof posts)[number]) => p.jobTitle || "Job";
  const companyOf = (p: (typeof posts)[number]) => p.company || (p.source !== "LINKEDIN" ? p.authorName : "") || "";
  const headline = posts
    .slice(0, 2)
    .map((p) => [titleOf(p), companyOf(p)].filter(Boolean).join(" at "))
    .join(", ");
  const subject = `Applied to ${n} job${n === 1 ? "" : "s"} for you: ${headline}${n > 2 ? ` and ${n - 2} more` : ""}`;
  const list = posts
    .map((p, i) => {
      const where = [companyOf(p), p.location].filter(Boolean).join(", ");
      const facts = [`Match ${p.matchScore}%`, `Sent to ${p.emails.split(",")[0]}`, `Found on ${sourceLabel(p.source)}`];
      const link = p.applyUrl || p.url;
      return [`${i + 1}. ${titleOf(p)}${where ? `, ${where}` : ""}`, `   ${facts.join(" · ")}`, link ? `   ${link}` : ""].filter(Boolean).join("\n");
    })
    .join("\n\n");
  const text = [
    `Hi ${first},`,
    "",
    `Auto-apply found new jobs that match your profile and applied to ${n} of them for you. Each recruiter got a short email with your resume tailored to that job:`,
    "",
    list,
    "",
    "Recruiters reply straight to your inbox. Watch for their replies over the next few days.",
    "",
    `See every application: ${appUrl("/applications")}`,
    `Change auto-apply settings: ${appUrl("/settings#autopilot")}`,
    "",
    "Esylivo",
  ].join("\n");
  return { subject, text };
}

async function sendAutoApplyDigest(user: User, posts: Post[]) {
  const { subject, text } = autoApplyDigest(user, posts);
  // The app's own mailer when configured; otherwise the user's connected mailbox, sent to themselves.
  if (process.env.SMTP_HOST) await sendEmail(user.email, subject, text);
  else await deliver(user, { to: user.email, subject, text });
}
