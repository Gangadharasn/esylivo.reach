// Turns the plain text of a resume PDF (or a LinkedIn "Save to PDF" export) into
// profile fields. Pure and dependency-free: heuristics only, never throws.

import { extractEmails, extractPhones } from "@/lib/extract";
import { canonicalSkill, skillsIn } from "@/lib/skills";

export type ParsedExperience = { role: string; company: string; start: string; end: string; bullets: string[] };
export type ParsedEducation = { degree: string; school: string; year: string; score: string };
export type ParsedProject = { name: string; description: string; tech: string };

export type ParsedResume = {
  name: string;
  headline: string;
  phone: string;
  email: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  yearsExperience: number;
  skills: string[];
  experience: ParsedExperience[];
  education: ParsedEducation[];
  projects: ParsedProject[];
  certifications: string[];
  currentCtc: string;
  expectedCtc: string;
  noticePeriod: string;
};

type Section = "header" | "summary" | "skills" | "experience" | "education" | "projects" | "certifications" | "contact" | "other";
type Item = { text: string; sec: Section; heading?: boolean };

export function emptyParsedResume(): ParsedResume {
  return {
    name: "", headline: "", phone: "", email: "", location: "", linkedin: "", website: "", summary: "",
    yearsExperience: 0, skills: [], experience: [], education: [], projects: [], certifications: [],
    currentCtc: "", expectedCtc: "", noticePeriod: "",
  };
}

export function parseResumeText(text: string): ParsedResume {
  try {
    return parse(typeof text === "string" ? text : "");
  } catch {
    return emptyParsedResume();
  }
}

// ---------- headings ----------

const HEADINGS: Record<Exclude<Section, "header">, string[]> = {
  summary: [
    "summary", "profile summary", "professional summary", "career summary", "profile", "about", "about me",
    "objective", "career objective", "professional profile", "executive summary", "overview", "personal profile",
  ],
  skills: [
    "skills", "technical skills", "key skills", "top skills", "core competencies", "skill set", "skillset",
    "technical expertise", "areas of expertise", "expertise", "tech stack", "technologies", "competencies",
    "it skills", "core skills", "professional skills", "technical proficiency", "skills and tools",
    "tools and technologies", "technical skills and tools", "soft skills",
  ],
  experience: [
    "experience", "work experience", "professional experience", "employment history", "employment",
    "work history", "career history", "internships", "internship", "internship experience",
    "relevant experience", "professional background", "experience summary",
  ],
  education: [
    "education", "academic", "academics", "academic background", "academic qualifications",
    "academic qualification", "educational qualifications", "educational qualification", "qualifications",
    "education and training", "academic details", "academic profile", "educational background", "education details",
  ],
  projects: [
    "projects", "academic projects", "personal projects", "key projects", "project", "project experience",
    "notable projects", "side projects", "project details", "major projects", "mini projects",
  ],
  certifications: [
    "certifications", "certification", "certificates", "licenses and certifications", "courses",
    "certifications and courses", "trainings", "training", "certifications and trainings", "licenses",
  ],
  contact: ["contact", "contact information", "contact details", "contact info"],
  other: [
    "languages", "languages known", "hobbies", "interests", "hobbies and interests", "achievements", "awards",
    "honors awards", "honors and awards", "honours and awards", "publications", "personal details",
    "personal information", "personal info", "declaration", "references", "extracurricular activities",
    "extra curricular activities", "volunteer experience", "volunteering", "strengths", "activities",
    "accomplishments", "patents", "positions of responsibility", "co curricular activities", "awards and achievements",
  ],
};

const INLINE_OK = new Set([
  "skills", "technical skills", "key skills", "core skills", "it skills", "skill set", "top skills",
  "certifications", "summary", "objective", "career objective", "profile summary", "professional summary",
]);

const norm = (s: string) =>
  s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();

const HEADING_LOOKUP = new Map<string, Section>(
  Object.entries(HEADINGS).flatMap(([sec, names]) => names.map((n) => [norm(n), sec as Section] as [string, Section])),
);

function headingOf(line: string): { section: Section; rest: string } | null {
  let s = line.trim();
  if (/^([A-Za-z]\s){2,}[A-Za-z]$/.test(s)) s = s.replace(/\s/g, ""); // "E X P E R I E N C E"
  s = s.replace(/^[#*=_\-–—•▪●:\s]+/, "").replace(/[#*=_\-–—:\s]+$/, "");
  if (!s || s.length > 50) {
    // fall through to inline check only
  } else {
    const sec = HEADING_LOOKUP.get(norm(s));
    if (sec && /^[A-Za-z]/.test(s)) return { section: sec, rest: "" };
  }
  const m = line.trim().match(/^([A-Za-z][A-Za-z &/-]{2,30}?)\s*[:–—]\s*(.+)$/);
  if (m && INLINE_OK.has(norm(m[1]))) {
    const sec = HEADING_LOOKUP.get(norm(m[1]));
    if (sec) return { section: sec, rest: m[2].trim() };
  }
  return null;
}

// ---------- vocabularies & patterns ----------

const BULLET = /^\s*[•\-*▪●◦○■□➢➤►▸‣⁃·–—✓✔]\s*/;
const ROLE =
  /\b(engineer|engineering manager|developer|manager|analyst|intern|internship|consultant|architect|designer|tester|lead|specialist|executive|associate|officer|administrator|admin|scientist|director|head|trainee|programmer|sde|sde\s*\d|qa|founder|co-founder|cto|ceo|vp|president|coordinator|technician|accountant|recruiter|member of technical staff|mts|devops|freelancer?|teacher|lecturer|professor|researcher|advisor|representative|apprentice)\b/i;
const COMPANY =
  /\b(ltd|limited|pvt|private|inc|llc|llp|corp|corporation|technologies|technology|solutions|systems|services|labs|consulting|consultancy|infotech|infosys|tcs|wipro|accenture|cognizant|capgemini|hcl|tech mahindra|ibm|deloitte|google|microsoft|amazon|flipkart|group|bank|company|enterprises|industries|ventures|softech|global)\b/i;
const NOT_NAME =
  /\b(resume|curriculum|vitae|cv|biodata|engineer|developer|manager|analyst|intern|consultant|architect|designer|tester|lead|specialist|executive|associate|officer|administrator|scientist|director|trainee|programmer|student|fresher|graduate|certified|certificate|certification|university|college|institute|school|technologies|solutions|limited|ltd|pvt|inc|services|systems|professional|english|hindi|kannada|tamil|telugu|marathi|bengali|malayalam|gujarati|punjabi|urdu|full|stack|software|web|data|cloud|frontend|backend|senior|junior|skills|summary|page|contact|mobile|email|phone|address|problem|solving|management|development|design|testing|communication|leadership|teamwork|analysis|marketing|business|fundamentals|foundations|essentials|professional|working|native|limited|elementary|bilingual)\b/i;
const PLACES = new Set(
  [
    "bengaluru", "bangalore", "mumbai", "navi mumbai", "pune", "hyderabad", "secunderabad", "chennai", "delhi",
    "new delhi", "noida", "greater noida", "gurgaon", "gurugram", "kolkata", "ahmedabad", "kochi", "cochin",
    "coimbatore", "trivandrum", "thiruvananthapuram", "jaipur", "indore", "chandigarh", "mysore", "mysuru",
    "mangalore", "mangaluru", "lucknow", "bhubaneswar", "nagpur", "vadodara", "surat", "visakhapatnam", "vizag",
    "madurai", "thane", "nashik", "ranchi", "patna", "bhopal", "guwahati", "dehradun", "vijayawada", "hubli",
    "belgaum", "tiruchirappalli", "trichy", "salem", "kanpur", "agra", "ghaziabad", "faridabad", "mohali",
    "karnataka", "maharashtra", "tamil nadu", "telangana", "kerala", "andhra pradesh", "uttar pradesh", "haryana",
    "west bengal", "gujarat", "rajasthan", "madhya pradesh", "odisha", "punjab", "bihar", "goa", "assam",
    "jharkhand", "uttarakhand", "india", "usa", "united states", "us", "uk", "united kingdom", "singapore", "uae",
    "united arab emirates", "dubai", "canada", "germany", "australia", "remote", "hybrid", "london", "toronto",
    "ka", "mh", "tn", "ts", "ap", "dl", "up",
  ].map((p) => p),
);

const MON =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATE = `(?:${MON}[\\s,-]*(?:\\d{4}|['’]\\s*\\d{2})|\\d{1,2}\\s*[/.-]\\s*(?:19|20)\\d{2}|(?:19|20)\\d{2})`;
const END = `(?:${DATE}|present|current(?:ly)?|now|ongoing|till\\s*(?:date|now)|to\\s*date|date)`;
const RANGE_SRC = `(?<![\\w/])(${DATE})\\s*(?:-|–|—|~|to|till|until)\\s*(${END})(?![\\w])`;
const RANGE = new RegExp(RANGE_SRC, "i");
const RANGE_G = new RegExp(RANGE_SRC, "gi");
const DURATION_PAREN = /\(\s*(?:less than (?:a|one) (?:year|month)|\d+\s*(?:years?|yrs?|months?|mos?))[^)]*\)/gi;
const DURATION_LINE = /^(?:\d+\s*(?:years?|yrs?|months?|mos?)\s*)+$/i;
const YEAR = /\b(?:19|20)\d{2}\b/g;
const DEGREE =
  /(?:^|[^A-Za-z])(B\.?\s?E\.?|B\.?\s?Tech|B\.?\s?Sc|B\.?\s?Com|B\.?\s?C\.?\s?A|B\.?\s?B\.?\s?A|B\.?\s?A\.|M\.?\s?C\.?\s?A|M\.?\s?B\.?\s?A|M\.?\s?Tech|M\.?\s?Sc|M\.?\s?E\.|M\.?\s?Com|M\.S\.|Ph\.?\s?D|Bachelor|Bachelors|Master|Masters|Diploma|PGDM|PGDCA|Class\s*(?:XII|X|10|12)(?:th)?|(?:10|12)th|XII|SSLC|SSC|HSC|PUC|Pre[- ]?University|Intermediate|Higher Secondary|Senior Secondary|Secondary School|Matriculation|CBSE|ICSE)(?![A-Za-z])/i;
/** Degree keyword present; short abbreviations must be written like one ("BE"/"B.E.", not the word "be"). */
function isDegree(s: string) {
  const m = s.match(DEGREE);
  if (!m) return false;
  const t = m[1];
  const letters = t.replace(/[^A-Za-z]/g, "");
  return letters.length > 3 || t.includes(".") || letters === letters.toUpperCase() || /^(bsc|msc|phd|bcom|mcom)$/i.test(letters);
}

const INSTITUTION =
  /\b(university|college|institute|institution|school|vidyalaya|vidyalayam|academy|polytechnic|iit|nit|iiit|bits|campus|vidyapeeth|mahavidyalaya)\b/i;
const TECH_LINE = /^(?:tech(?:nologies|nology)?(?:\s*stack)?|tech\s*used|stack|tools(?:\s*used)?|built\s*with|environment|skills\s*used)\s*[:\-–]\s*(.+)$/i;

// ---------- small helpers ----------

const clip = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max).trim();
const stripBullet = (s: string) => s.replace(BULLET, "").trim();
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);

function isPlace(s: string) {
  const t = s.replace(/\(.*?\)/g, "").trim();
  if (!t || t.length > 60) return false;
  const pieces = t.split(/\s*[,/]\s*/).map((p) => p.toLowerCase().replace(/\.$/, "").trim()).filter(Boolean);
  if (!pieces.length || pieces.some((p) => words(p).length > 3 || /\d/.test(p))) return false;
  return pieces.some((p) => PLACES.has(p)) && pieces.every((p) => /^[a-z .'-]+$/.test(p));
}

const isContact = (s: string) =>
  /@|https?:\/\/|www\.|linkedin\.com|github\.com|\(linkedin\)|\(mobile\)|\(personal\)|\(portfolio\)/i.test(s) ||
  extractPhones(s).length > 0;

function isNameLike(s: string) {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length < 4 || t.length > 50) return false;
  const w = words(t);
  if (w.length < 2 || w.length > 4) return false;
  if (!w.every((x) => /^[A-Z][A-Za-z'.-]*$/.test(x))) return false;
  if (!w.some((x) => /[A-Za-z]{2,}/.test(x))) return false;
  if (NOT_NAME.test(t) || skillsIn(t).length || isPlace(t) || headingOf(t)) return false;
  return true;
}

function titleCase(s: string) {
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|[\s'.-])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());
}

function dedupe(list: string[]) {
  const seen = new Set<string>();
  return list.filter((x) => {
    const k = x.toLowerCase();
    if (!x || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Joins wrapped lines into bullets: a marker starts a bullet; without markers, sentences end at . ! ? */
function toBullets(lines: string[]) {
  const hasMarkers = lines.some((l) => BULLET.test(l));
  const out: string[] = [];
  let open = false;
  for (const raw of lines) {
    const marked = BULLET.test(raw);
    const l = stripBullet(raw);
    if (!l) continue;
    const startNew = !open || marked || (!hasMarkers && /[.!?]$/.test(out[out.length - 1] ?? ""));
    if (startNew || !out.length) out.push(l);
    else out[out.length - 1] += " " + l;
    open = true;
  }
  return out;
}

// ---------- dates ----------

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function normDate(s: string) {
  const t = s.replace(/\s+/g, " ").trim();
  if (/^(present|current(ly)?|now|ongoing|till\s*(date|now)|to\s*date|date)$/i.test(t)) return "Present";
  return t;
}

function monthIndex(s: string, now: Date): number | null {
  const t = s.toLowerCase().trim();
  if (t === "present") return now.getFullYear() * 12 + now.getMonth();
  const mon = t.match(/^([a-z]{3})[a-z]*\.?[\s,-]*(?:(\d{4})|['’]\s*(\d{2}))$/);
  if (mon) {
    const m = MONTHS.indexOf(mon[1]);
    const y = mon[2] ? Number(mon[2]) : 2000 + Number(mon[3]);
    return m < 0 ? null : y * 12 + m;
  }
  const num = t.match(/^(\d{1,2})\s*[/.-]\s*(\d{4})$/);
  if (num) return Number(num[2]) * 12 + Math.min(11, Math.max(0, Number(num[1]) - 1));
  const yr = t.match(/^(\d{4})$/);
  if (yr) return Number(yr[1]) * 12;
  return null;
}

// ---------- main ----------

function parse(text: string): ParsedResume {
  const out = emptyParsedResume();
  if (!text.trim()) return out;

  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/[\t ​]+/g, " ").replace(/\s+/g, " ").trim())
    .filter((l) => l && !/^page \d+ of \d+$/i.test(l) && !/^-- \d+ of \d+ --$/.test(l));
  if (!lines.length) return out;

  const linkedinMode =
    /linkedin\.com\/in\//i.test(text) && (/^\s*top skills\s*$/im.test(text) || /\(linkedin\)/i.test(text) || /^page \d+ of \d+$/im.test(text));

  // Section assignment.
  const items: Item[] = [];
  let cur: Section = "header";
  for (const line of lines) {
    const h = headingOf(line);
    if (h) {
      cur = h.section;
      items.push({ text: line, sec: cur, heading: true });
      if (h.rest) items.push({ text: h.rest, sec: cur });
    } else items.push({ text: line, sec: cur });
  }

  // ----- name / headline / location -----
  let nameIdx = -1;
  if (linkedinMode) {
    let firstMain = items.findIndex((it) => it.heading && (it.sec === "summary" || it.sec === "experience"));
    if (firstMain < 0) firstMain = Math.min(items.length, 40);
    for (let i = 0; i < firstMain; i++) if (!items[i].heading && isNameLike(items[i].text)) nameIdx = i;
    if (nameIdx >= 0) for (let i = nameIdx; i < firstMain; i++) items[i].sec = "header";
  }
  if (nameIdx < 0) {
    const limit = Math.min(items.length, 12);
    for (let i = 0; i < limit && nameIdx < 0; i++) {
      if (items[i].heading || (items[i].sec !== "header" && items[i].sec !== "contact")) continue;
      const first = items[i].text.split(/\s*[|•·]\s*|\s+[–—-]\s+|,\s+/)[0] ?? "";
      if (isNameLike(first)) nameIdx = i;
    }
  }
  if (nameIdx >= 0) {
    const first = items[nameIdx].text.split(/\s*[|•·]\s*|\s+[–—-]\s+|,\s+/)[0];
    out.name = clip(titleCase(first), 100);
  }

  const headerItems = items.filter((it) => it.sec === "header" && !it.heading);

  // Location
  const locLabel = text.match(/(?:^|\n|\|)\s*(?:location|address|current location|city)\s*[:\-–]\s*([^\n|]+)/i);
  if (locLabel) out.location = clip(locLabel[1], 100);
  if (!out.location) {
    const pool = linkedinMode && nameIdx >= 0 ? items.slice(nameIdx, nameIdx + 8) : headerItems.slice(0, 15);
    for (const it of pool) {
      if (it.heading) continue;
      const part = it.text.split(/\s*[|•·]\s*/).find((p) => isPlace(p));
      if (part) {
        out.location = clip(part, 100);
        break;
      }
    }
  }

  // Headline
  if (nameIdx >= 0) {
    if (linkedinMode) {
      const parts: string[] = [];
      for (let i = nameIdx + 1; i < items.length && parts.length < 3; i++) {
        const it = items[i];
        if (it.heading || it.sec !== "header" || isPlace(it.text) || isContact(it.text)) break;
        parts.push(it.text);
      }
      out.headline = clip(parts.join(" "), 120);
    } else {
      const sameLine = items[nameIdx].text.split(/\s*[|•·]\s*|\s+[–—-]\s+/).slice(1).find((p) => p && !isContact(p) && !isPlace(p));
      if (sameLine) out.headline = clip(sameLine, 120);
      for (let i = nameIdx + 1; !out.headline && i < Math.min(items.length, nameIdx + 4); i++) {
        const it = items[i];
        if (it.heading) break;
        if (/^\s*(?:address|location|email|e-mail|mobile|phone|contact|dob|date of birth)\b/i.test(it.text)) continue;
        const cand = it.text.split(/\s*[|•]\s*/).filter((p) => p && !isContact(p) && !isPlace(p)).join(" | ");
        if (cand && cand.length <= 120 && words(cand).length <= 14 && !/[.]$/.test(cand) && /[A-Za-z]{3}/.test(cand)) out.headline = clip(cand, 120);
      }
    }
  }
  if (!out.headline) {
    const role = headerItems.find((it) => ROLE.test(it.text) && it.text.length <= 120 && !isContact(it.text) && !/[.]$/.test(it.text));
    if (role) out.headline = clip(role.text, 120);
  }

  // ----- contact details -----
  out.email = extractEmails(text)[0] ?? "";
  const noUrls = text.replace(/\S*(?:www\.|https?:|linkedin|github|\.com\/|\.in\/|\.io\/)\S*/gi, " ");
  out.phone = clip(extractPhones(noUrls)[0] ?? "", 30);

  // LinkedIn URLs often wrap onto the next line in the PDF export.
  const joined = lines.map((l, i) => (/linkedin\.com\/in\/\S*$/i.test(l) && lines[i + 1] && /^[\w%-]+\/?\s*(\(linkedin\))?$/i.test(lines[i + 1]) ? l + lines[i + 1] : l)).join("\n");
  const li = joined.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([A-Za-z0-9_%-]+)/i);
  if (li) out.linkedin = clip(`https://www.linkedin.com/in/${li[1]}`, 300);
  const site = (
    joined.match(/\b(?:https?:\/\/|www\.)(?![a-z.]*linkedin\.com)[^\s|,()<>]+/i) ??
    joined.match(/\b(?:github\.com|gitlab\.com|behance\.net|dribbble\.com)\/[^\s|,()<>]+/i) ??
    joined.match(/\b[a-z0-9-]+\.(?:dev|io|me|com|in|net|org|app|site|tech)(?:\/\S*)?(?=\s*\((?:personal|portfolio|company|blog|other)\))/i)
  )?.[0];
  if (site) out.website = clip(site.replace(/[.,;:]+$/, ""), 300);

  // ----- sections -----
  const sec = (s: Section) => items.filter((it) => it.sec === s && !it.heading).map((it) => it.text);
  const extraSkills: string[] = [];

  // Summary
  let summaryLines = sec("summary");
  if (!summaryLines.length) summaryLines = headerItems.map((i) => i.text).filter((t) => words(t).length >= 15 && !isContact(t));
  out.summary = clip(summaryLines.map(stripBullet).join(" "), 1500);

  // Skills
  const listed: string[] = [];
  const addSkillItems = (line: string) => {
    let l = stripBullet(line);
    const label = l.match(/^([A-Za-z][A-Za-z &/()-]{1,35}?)\s*[:\-–]\s+(.+)$/);
    if (label) l = label[2];
    else if (/:$/.test(l)) return;
    for (const piece of l.split(/\s*(?:[,|•·;▪●]|\s-\s|\band\b)\s*/i)) {
      const p = piece.replace(/^[(\s]+|[.)\s]+$/g, "").trim();
      if (!p || p.length > 40 || words(p).length > 4 || !/[A-Za-z]/.test(p) || /[.!?]\s/.test(p)) continue;
      listed.push(canonicalSkill(p));
    }
  };
  for (const l of sec("skills")) addSkillItems(l);

  // Experience
  out.experience = parseExperience(sec("experience"), linkedinMode, (l) => extraSkills.push(l)).slice(0, 15);

  // Projects
  out.projects = parseProjects(sec("projects"), (l) => extraSkills.push(l)).slice(0, 15);
  for (const l of extraSkills) addSkillItems(l);

  // Education
  out.education = parseEducation(sec("education"), linkedinMode).slice(0, 10);

  // Certifications
  out.certifications = dedupe(
    toCertLines(sec("certifications"))
      .map((l) => clip(l, 200))
      .filter((l) => /[A-Za-z]{3}/.test(l)),
  ).slice(0, 30);

  const detectText = items
    .filter((it) => !it.heading && ["summary", "skills", "experience", "projects", "certifications"].includes(it.sec))
    .map((it) => it.text.replace(/\S+@\S+|\S*(?:https?:|www\.)\S*/g, " "))
    .join("\n");
  out.skills = dedupe([...listed, ...skillsIn(detectText)].map((s) => clip(s, 60)).filter(Boolean)).slice(0, 80);

  // Years of experience
  const explicit = text.match(
    /(\d{1,2})(?:\.\d+)?\s*\+?\s*(?:years?|yrs?)\b(?:\s*(?:and\s*)?\d{1,2}\s*months?)?\s*(?:of\s+)?(?:[a-z-]+\s+){0,3}?(?:experience|exp)\b/i,
  );
  if (explicit) out.yearsExperience = Number(explicit[1]);
  else if (out.experience.length) {
    const now = new Date();
    let min = Infinity;
    let max = -Infinity;
    for (const e of out.experience) {
      const s = monthIndex(e.start, now);
      const en = monthIndex(e.end, now);
      if (s !== null) min = Math.min(min, s);
      if (en !== null) max = Math.max(max, en);
    }
    if (Number.isFinite(min) && Number.isFinite(max) && max > min) out.yearsExperience = Math.floor((max - min) / 12);
  }
  out.yearsExperience = Math.max(0, Math.min(60, Math.floor(out.yearsExperience || 0)));

  // CTC / notice
  const grab = (re: RegExp) => {
    const m = text.match(re);
    if (!m) return "";
    const v = m[1].split(/\s*(?:\||;|•|,\s*(?=[A-Z][a-z])|\b(?:expected|current|notice|ectc|cctc|location|preferred)\b)/i)[0];
    return clip(v.replace(/[.,:\s-]+$/, ""), 40);
  };
  out.currentCtc = grab(/\b(?:current|present)\s*(?:ctc|salary|package|compensation)\s*(?:\([^)]*\))?\s*[:\-–=]?\s*([^\n]+)/i) || grab(/\bcctc\s*[:\-–=]?\s*([^\n]+)/i);
  out.expectedCtc = grab(/\bexpected\s*(?:ctc|salary|package|compensation)\s*(?:\([^)]*\))?\s*[:\-–=]?\s*([^\n]+)/i) || grab(/\bectc\s*[:\-–=]?\s*([^\n]+)/i);
  out.noticePeriod = grab(/\bnotice\s*period\s*[:\-–=]?\s*([^\n]+)/i);

  return out;
}

function toCertLines(lines: string[]) {
  const hasMarkers = lines.some((l) => BULLET.test(l));
  return hasMarkers ? toBullets(lines) : lines.map(stripBullet);
}

// ---------- experience ----------

function splitRoleCompany(units: string[], linkedin: boolean): { role: string; company: string } {
  for (const u of units) {
    const at = u.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
    if (at && ROLE.test(at[1])) return { role: at[1], company: at[2] };
  }
  let parts = units;
  if (parts.length === 1) parts = units[0].split(/\s*[|•·]\s*|\s+[–—-]\s+|,\s+/).filter(Boolean);
  if (parts.length === 0) return { role: "", company: "" };
  if (parts.length === 1) return ROLE.test(parts[0]) ? { role: parts[0], company: "" } : { role: "", company: parts[0] };
  const [a, b] = parts;
  const roleA = ROLE.test(a);
  const roleB = ROLE.test(b);
  if (roleA && !roleB) return { role: a, company: b };
  if (roleB && !roleA) return { role: b, company: a };
  const compA = COMPANY.test(a);
  const compB = COMPANY.test(b);
  if (compA && !compB) return { role: b, company: a };
  if (compB && !compA) return { role: a, company: b };
  return linkedin ? { role: b, company: a } : { role: a, company: b };
}

function dropPlaces(s: string) {
  const pieces = s.split(/(\s*[|•·]\s*|\s+[–—-]\s+|,\s+)/);
  // Rebuild without place pieces (keep the separator before a kept piece).
  const kept: string[] = [];
  for (let i = 0; i < pieces.length; i += 2) {
    const p = pieces[i].trim();
    if (!p || isPlace(p)) continue;
    kept.push((kept.length && pieces[i - 1] ? pieces[i - 1] : "") + p);
  }
  return kept.join("").replace(/^[\s|,–—-]+|[\s|,–—-]+$/g, "").trim();
}

function isTitleish(l: string) {
  if (BULLET.test(l) || l.length > 90 || words(l).length > 12) return false;
  if (/[.;!?]$/.test(l) || /^[a-z]/.test(l) || RANGE.test(l) || isContact(l)) return false;
  if (TECH_LINE.test(l)) return false;
  return true;
}

function parseExperience(lines: string[], linkedin: boolean, onSkills: (l: string) => void): ParsedExperience[] {
  const dateIdx: number[] = [];
  lines.forEach((l, i) => {
    if (RANGE.test(l)) dateIdx.push(i);
  });
  if (!dateIdx.length) return [];

  const heads: number[] = []; // first index of each entry's title block
  const titleSets: number[][] = [];
  dateIdx.forEach((d, k) => {
    const floor = k === 0 ? -1 : dateIdx[k - 1];
    const titles: number[] = [];
    let first = d;
    for (let i = d - 1; i > floor && titles.length < 2; i--) {
      const l = lines[i];
      if (DURATION_LINE.test(l)) {
        first = i;
        continue;
      }
      if (i === floor + 1 && k > 0 && isPlace(l)) break; // previous entry's location line
      if (!isTitleish(l)) break;
      if (isPlace(l)) break;
      titles.unshift(i);
      first = i;
    }
    heads.push(first);
    titleSets.push(titles);
  });

  const out: ParsedExperience[] = [];
  dateIdx.forEach((d, k) => {
    const m = lines[d].match(RANGE);
    if (!m) return;
    const rest = dropPlaces(
      lines[d].replace(RANGE_G, " ").replace(DURATION_PAREN, " ").replace(/[()]/g, " ").replace(/\s+/g, " ").replace(/^[\s|,–—:-]+|[\s|,–—:-]+$/g, ""),
    );
    const units = titleSets[k].map((i) => dropPlaces(lines[i])).filter(Boolean);
    if (rest && /[A-Za-z]{2}/.test(rest)) units.push(rest);
    let { role, company } = splitRoleCompany(units, linkedin);
    // LinkedIn lists several roles under one company heading; reuse it.
    if (!company && role && out.length && linkedin) company = out[out.length - 1].company;

    const endBody = k + 1 < dateIdx.length ? heads[k + 1] : lines.length;
    const body: string[] = [];
    for (let i = d + 1; i < endBody; i++) {
      const l = lines[i];
      if (body.length === 0 && (isPlace(l) || DURATION_LINE.test(l))) continue;
      const tech = stripBullet(l).match(TECH_LINE) ?? stripBullet(l).match(/^skills\s*:\s*(.+)$/i);
      if (tech) {
        onSkills(tech[1]);
        continue;
      }
      body.push(l);
    }
    // "Role ........ Jan 2022 – Present" with the company on the next line (common layout,
    // and the one this app's own resumes use): take that line as the company.
    if (!company && role && body.length && !BULLET.test(body[0]) && isTitleish(body[0]) && !isPlace(body[0])) {
      company = body.shift()!.trim();
    }
    const bullets = toBullets(body).map((b) => clip(b, 400)).filter((b) => b.length > 1).slice(0, 12);
    out.push({
      role: clip(role.replace(/[,|:–—-]+$/, ""), 120),
      company: clip(company.replace(/[,|:–—-]+$/, ""), 120),
      start: clip(normDate(m[1]), 30),
      end: clip(normDate(m[2]), 30),
      bullets,
    });
  });
  return out;
}

// ---------- education ----------

function scoreIn(s: string) {
  let m = s.match(/\b(cgpa|gpa|cpi|sgpa)\b\s*(?:of\s*)?[:\-–]?\s*(\d{1,2}(?:\.\d{1,2})?)(\s*\/\s*\d{1,2}(?:\.\d+)?)?/i);
  if (m) return `${m[1].toUpperCase()} ${m[2]}${m[3] ? m[3].replace(/\s/g, "") : ""}`;
  m = s.match(/(\d{1,2}(?:\.\d{1,2})?)(\s*\/\s*10(?:\.0)?)?\s*(cgpa|gpa|cpi|sgpa)\b/i);
  if (m) return `${m[3].toUpperCase()} ${m[1]}${m[2] ? m[2].replace(/\s/g, "") : ""}`;
  m = s.match(/(\d{2,3}(?:\.\d{1,2})?)\s*%/);
  if (m && Number(m[1]) <= 100) return `${m[1]}%`;
  m = s.match(/\b(?:percentage|marks|score|aggregate)\s*[:\-–]?\s*(\d{2,3}(?:\.\d{1,2})?)/i);
  if (m && Number(m[1]) <= 100) return `${m[1]}%`;
  return "";
}

function cleanDegree(s: string) {
  return s
    .replace(RANGE_G, " ")
    .replace(/\([^)]*\b(?:19|20)\d{2}\b[^)]*\)/g, " ")
    .replace(/\b(?:cgpa|gpa|cpi|sgpa|percentage|marks|score|aggregate)\b\s*[:\-–]?\s*\d{1,3}(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?/gi, " ")
    .replace(/\d{1,3}(?:\.\d+)?\s*%/g, " ")
    .replace(/\b(?:19|20)\d{2}\b/g, " ")
    .replace(/\b(?:year|passing|passed out|batch|graduated|graduation)\s*:?/gi, " ")
    .replace(/\(\s*\)/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s|,·•:–—-]+|[\s|,·•:–—-]+$/g, "")
    .trim();
}

function parseEducation(lines: string[], linkedin: boolean): ParsedEducation[] {
  const clean = lines.map(stripBullet).filter(Boolean);
  const groups: { lines: string[]; schoolBefore: string }[] = [];
  let pending: string[] = [];
  for (let i = 0; i < clean.length; i++) {
    const l = clean[i];
    if (isDegree(l)) {
      let schoolBefore = "";
      const prevGroup = groups[groups.length - 1];
      const prevLine = pending.length ? pending[pending.length - 1] : prevGroup && prevGroup.lines.length > 1 ? prevGroup.lines[prevGroup.lines.length - 1] : "";
      if (prevLine && !isDegree(prevLine) && (INSTITUTION.test(prevLine) || linkedin) && !/^[\d\s().:%/–—-]+$/.test(prevLine) && !scoreIn(prevLine)) {
        schoolBefore = prevLine;
        if (pending.length) pending.pop();
        else prevGroup.lines.pop();
      }
      groups.push({ lines: [l], schoolBefore });
      pending = [];
    } else if (groups.length) groups[groups.length - 1].lines.push(l);
    else pending.push(l);
  }
  // No degree keywords at all: treat each institution line as an entry.
  if (!groups.length) {
    for (const l of clean) if (INSTITUTION.test(l)) groups.push({ lines: [l], schoolBefore: "" });
  }

  return groups.map(({ lines: g, schoolBefore }) => {
    const all = [schoolBefore, ...g].join(" | ");
    const head = g[0];
    let degree = head;
    let school = schoolBefore;
    let parts = head.split(/\s*[|•·]\s*|\s+[–—]\s+|\t/).filter(Boolean);
    if (parts.length === 1) {
      const from = head.match(/^(.+?)\s+(?:from|at)\s+(.+)$/i);
      if (from && isDegree(from[1])) parts = [from[1], from[2]];
      else if (INSTITUTION.test(head)) parts = head.split(/,\s+/);
    }
    const degreePart = parts.find((p) => isDegree(p)) ?? head;
    degree = degreePart;
    if (!school) {
      const inLine = parts.find((p) => p !== degreePart && INSTITUTION.test(p));
      if (inLine) {
        const idx = parts.indexOf(degreePart);
        // Keep the degree's field ("B.Tech, Computer Science, XYZ College") but drop the school from it.
        degree = parts.slice(idx, parts.indexOf(inLine) > idx ? parts.indexOf(inLine) : undefined).filter((p) => !INSTITUTION.test(p)).join(", ") || degreePart;
        school = inLine;
      }
    }
    if (!school) {
      const next = g.slice(1).find((l) => INSTITUTION.test(l)) ??
        g.slice(1).find((l) => /[A-Za-z]{3}/.test(cleanDegree(l)) && !scoreIn(l) && !/^(?:year|cgpa|gpa|percentage|score|marks)/i.test(l));
      if (next) school = next.split(/\s*[|•·]\s*|\s+[–—]\s+/).find((p) => INSTITUTION.test(p)) ?? next;
    }
    if (!school) {
      const other = parts.find((p) => p !== degreePart && cleanDegree(p) && /[A-Za-z]{3}/.test(cleanDegree(p)));
      if (other) school = other;
    }
    const years = all.match(YEAR) ?? [];
    return {
      degree: clip(cleanDegree(degree), 150),
      school: clip(cleanDegree(school), 150),
      year: years.length ? years[years.length - 1] : "",
      score: clip(scoreIn(all), 40),
    };
  }).filter((e) => e.degree || e.school);
}

// ---------- projects ----------

function parseProjects(lines: string[], onSkills: (l: string) => void): ParsedProject[] {
  const groups: { name: string; body: string[]; tech: string }[] = [];
  let prevEnded = true;
  for (const raw of lines) {
    const l = stripBullet(raw);
    if (!l) continue;
    const tech = l.match(TECH_LINE);
    if (tech) {
      if (groups.length) groups[groups.length - 1].tech = tech[1];
      onSkills(tech[1]);
      prevEnded = true;
      continue;
    }
    const isName =
      !BULLET.test(raw) && l.length <= 100 && words(l).length <= 12 && !/[.!?]$/.test(l) && !/^[a-z]/.test(l);
    if (isName && prevEnded) {
      groups.push({ name: l, body: [], tech: "" });
      prevEnded = false;
      continue;
    }
    if (!groups.length) groups.push({ name: "", body: [], tech: "" });
    groups[groups.length - 1].body.push(raw);
    prevEnded = BULLET.test(raw) || /[.!?]$/.test(l);
  }

  return groups.map((g) => {
    let name = g.name.replace(RANGE_G, " ").replace(/\s+/g, " ").trim();
    let tech = g.tech;
    let desc = toBullets(g.body).join(" ");
    const paren = name.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (paren && skillsIn(paren[2]).length) {
      name = paren[1];
      tech ||= paren[2];
    }
    const split = name.match(/^(.+?)\s*(?:\||–|—|\s-\s|:)\s*(.+)$/);
    if (split) {
      name = split[1];
      if (skillsIn(split[2]).length && split[2].split(/[,|]/).length > 1) tech ||= split[2];
      else desc = [split[2], desc].filter(Boolean).join(". ");
    }
    if (!tech) tech = skillsIn(`${name}\n${desc}`).join(", ");
    return { name: clip(name.replace(/[\s|,:–—-]+$/, ""), 120), description: clip(desc, 600), tech: clip(tech, 200) };
  }).filter((p) => p.name || p.description);
}
