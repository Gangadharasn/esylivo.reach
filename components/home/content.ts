/**
 * Landing page copy. Sections stay presentational; everything they say lives here.
 * Facts (job sites, steps, features, pricing, FAQ) come from what the app actually does.
 */
import {
  Filter,
  Lock,
  MailCheck,
  ShieldCheck,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";

import {
  FREE_CREDIT_USD,
  PRO_CREDIT_USD,
  PRO_PRICE_USD,
} from "@/lib/pricing";

export const brand = {
  name: "Esylivo JobHunt",
  tagline: "Job search ends. New role begins!",
  sites: ["LinkedIn", "Naukri", "Indeed India", "Foundit"],
  demoLogin: "Demo login: demo@esylivo.com / demo1234",
};

export const nav = {
  links: [
    { label: "How it works", href: "#how" },
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
  ],
  login: { label: "Log in", href: "/login" },
  cta: { label: "Start free", href: "/register" },
};

export const hero = {
  proof: [`$${FREE_CREDIT_USD} free credit`, "No card needed", "Works with Gmail"],
  headline: ["Job Search Ends.", "New Role Begins!"],
  subhead:
    "We search LinkedIn, Naukri, Indeed and Foundit for you, find recruiters' contacts, and send each one a resume tailored to their job.",
  cta: { label: "Start Free", href: "/register" },
};

export const infoA = {
  headline: "Four Job Sites. One Search. Every Few Hours.",
  body: "Tell us the roles you want, or just fill in your profile. We turn it into searches on LinkedIn, Naukri, Indeed India and Foundit, then keep looking on our own while you're away.",
  cta: { label: "Create Free Account", href: "/register" },
};

export const infoB = {
  headline: "Real Contacts. Resumes Built For Each Job.",
  body: "Every post becomes a clean row with the recruiter's email and mobile number, the role, salary and a match score. Then your resume is reshaped around what that employer asked for.",
  cta: { label: "See How It Works", href: "#how" },
};

export const bento = {
  talent: {
    eyebrow: "Tailor & Apply",
    title: "Your resume, rebuilt for every job description",
    cta: { label: "Try It Free", href: "/register" },
    pills: ["Resume", "Tailor", "Apply", "Hired"],
  },
  roles: {
    eyebrow: "Search",
    title: "The job sites you already use, searched for you.",
    cta: { label: "Start Searching", href: "/register" },
    chips: ["LinkedIn", "Naukri", "Indeed India", "Foundit"],
  },
};

export type Job = {
  title: string;
  company: string;
  location: string;
  tags: string[];
};

export const featured = {
  headline: "Every Post Becomes A Row With Real Contacts.",
  cta: { label: "Create Free Account", href: "/register" },
  // Illustrative rows showing what a found job looks like.
  jobs: [
    {
      title: "React Developer",
      company: "Found on LinkedIn",
      location: "Bengaluru, hybrid",
      tags: ["Email found", "Mobile found", "92% match"],
    },
    {
      title: "Data Analyst",
      company: "Found on Naukri",
      location: "Pune, on-site",
      tags: ["Email found", "SQL", "84% match"],
    },
  ] satisfies Job[],
};

export const statement = {
  headline: "Walk Into The Interview Ready.",
  label: "ATS check & interview prep",
  body: "Getting the call is half the job. Score your resume the way an applicant tracking system reads it, then practise with a mock interviewer on about 100 questions across React, Node, SQL, Python, system design and HR. Answer by typing or speaking and get scored.",
};

export const productPreview = {
  headline: "Stop Scrolling. Start Hunting.",
  login: { label: "Try The Demo", href: "/login" },
  signup: { label: "Start Free", href: "/register" },
};

export type Feature = {
  icon: LucideIcon;
  title: string;
  body: string;
  hue: number;
};

export const features = {
  headline: "Everything You Need, Nothing You Don't",
  cta: { label: "Start Free", href: "/register" },
  items: [
    { icon: Zap, title: "Fully automatic", body: "Log in once and searching starts on its own. Turn on auto-apply and strong new matches get your application.", hue: 18 },
    { icon: Filter, title: "Filter what matters", body: "Show posts with an email, a mobile number or both, by match score, by site or by status.", hue: 210 },
    { icon: MailCheck, title: "Applications log", body: "See every application in one place, with send failures explained in plain words.", hue: 150 },
    { icon: ShieldCheck, title: "Safe by design", body: "Daily send caps and no repeat emails to the same recruiter within 30 days.", hue: 260 },
    { icon: Lock, title: "Private and encrypted", body: "Your data stays in your account. Mail passwords are stored encrypted.", hue: 0 },
    { icon: Sparkles, title: "AI when you want it", body: "Everything works free without AI. Connect any AI model for written summaries and interview feedback.", hue: 40 },
  ] satisfies Feature[],
};

export const pricing = {
  headline: "Start Free. Upgrade When It's Working.",
  body: "Searching job sites uses credits. Everything else, like tailored resumes, ATS checks and interview prep, is included.",
  plans: [
    {
      name: "Free",
      price: "$0",
      period: "",
      note: "To try it out properly",
      items: [
        `$${FREE_CREDIT_USD} of search credit on sign-up`,
        "All four job sites",
        "Tailored resumes & ATS check",
        "Email apply from your Gmail",
        "Interview prep",
      ],
      cta: { label: "Start Free", href: "/register" },
      featured: false,
    },
    {
      name: "Pro",
      price: `$${PRO_PRICE_USD}`,
      period: "/month",
      note: "For an active job search",
      items: [
        `$${PRO_CREDIT_USD} of search credit every month`,
        "Unused credit carries over",
        "Automatic search every few hours",
        "Auto-apply to strong matches",
        "Everything in Free",
      ],
      cta: { label: "Get Pro", href: "/register" },
      featured: true,
    },
  ],
};

export const faq = {
  headline: "Frequently Asked Questions",
  body: "Want to see it working first? Log in to the live demo.",
  cta: { label: "Try The Demo", href: "/login" },
  items: [
    {
      q: "Which job sites does it search?",
      a: "LinkedIn hiring posts, Naukri, Indeed India and Foundit. You choose which sites to use, and if one site is down the others' results are still saved.",
    },
    {
      q: "Does it apply on Naukri, Indeed or Foundit for me?",
      a: "Those sites need your own logged-in account, so we open the job on the site in one click and mark it as applied. For posts with a recruiter email, we send the application from your own mailbox.",
    },
    {
      q: "Will my resume pass applicant tracking systems (ATS)?",
      a: "All four templates are single-column with plain headings and real text, so ATS software can read them. The built-in ATS check scores your resume against any job and tells you what to fix.",
    },
    {
      q: "What do credits pay for?",
      a: `Searching job sites costs us money, so each search uses a little credit. You get $${FREE_CREDIT_USD} free when you sign up. Pro adds $${PRO_CREDIT_USD} every month, and unused credit carries over.`,
    },
    {
      q: "Do I need an AI subscription?",
      a: "No. Resume tailoring, ATS checks and interview prep all work free. AI is optional and only adds written summaries, custom questions and interviewer-style feedback.",
    },
  ],
};

export const footer = {
  links: [
    { label: "How it works", href: "#how" },
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
  ],
  account: [
    { label: "Log in", href: "/login" },
    { label: "Start free", href: "/register" },
    { label: "Try the demo", href: "/login" },
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
  ],
  legal: "Not affiliated with LinkedIn, Naukri, Indeed or Foundit.",
};
