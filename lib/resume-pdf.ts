import "server-only";

import path from "node:path";
import PDFDocument from "pdfkit";

import { templateById, type ResumeTemplateId } from "@/lib/resume-templates";
import type { TailoredResume } from "@/lib/tailor";

const FONT_DIR = path.join(process.cwd(), "assets", "fonts");
const poppins = (name: string) => path.join(FONT_DIR, `Poppins-${name}.ttf`);

type Fonts = { R: string; M: string; SB: string; B: string };
const FONTS: Record<"Poppins" | "Times" | "Helvetica", Fonts> = {
  Poppins: { R: poppins("Regular"), M: poppins("Medium"), SB: poppins("SemiBold"), B: poppins("Bold") },
  Times: { R: "Times-Roman", M: "Times-Roman", SB: "Times-Bold", B: "Times-Bold" },
  Helvetica: { R: "Helvetica", M: "Helvetica", SB: "Helvetica-Bold", B: "Helvetica-Bold" },
};

/** Colours and type sizes per template. Layout (header, headings, bullets...) comes from the template itself. */
type Theme = {
  accentSoft: string;
  /** Text colour used on top of the accent (band header subtitle). */
  onAccent: string;
  ink: string;
  soft: string;
  line: string;
  nameSize: number;
  sectionSize: number;
  /** Uppercase section headings (never letter-spaced, so parsers still read "EXPERIENCE"). */
  upper: boolean;
  chipRadius: number;
};

const THEMES: Record<ResumeTemplateId, Theme> = {
  modern: { accentSoft: "#EDE9FE", onAccent: "#EDE9FE", ink: "#111827", soft: "#4B5563", line: "#E5E7EB", nameSize: 24, sectionSize: 10.5, upper: true, chipRadius: 8 },
  classic: { accentSoft: "#F3F4F6", onAccent: "#F3F4F6", ink: "#111827", soft: "#374151", line: "#111827", nameSize: 22, sectionSize: 11.5, upper: true, chipRadius: 8 },
  minimal: { accentSoft: "#F1F5F9", onAccent: "#F1F5F9", ink: "#0F172A", soft: "#64748B", line: "#E2E8F0", nameSize: 22, sectionSize: 10, upper: true, chipRadius: 8 },
  bold: { accentSoft: "#CCFBF1", onAccent: "#CCFBF1", ink: "#111827", soft: "#4B5563", line: "#99F6E4", nameSize: 26, sectionSize: 11, upper: true, chipRadius: 8 },
  executive: { accentSoft: "#E0E7FF", onAccent: "#E0E7FF", ink: "#0F172A", soft: "#475569", line: "#1E3A8A", nameSize: 24, sectionSize: 11.5, upper: true, chipRadius: 3 },
  elegant: { accentSoft: "#FFE4E6", onAccent: "#FFE4E6", ink: "#1F2937", soft: "#6B7280", line: "#FECDD3", nameSize: 24, sectionSize: 11, upper: false, chipRadius: 8 },
  corporate: { accentSoft: "#DBEAFE", onAccent: "#DBEAFE", ink: "#0F172A", soft: "#475569", line: "#BFDBFE", nameSize: 24, sectionSize: 10.5, upper: true, chipRadius: 3 },
  creative: { accentSoft: "#FFEDD5", onAccent: "#FFEDD5", ink: "#1C1917", soft: "#57534E", line: "#FED7AA", nameSize: 26, sectionSize: 11, upper: true, chipRadius: 8 },
  compact: { accentSoft: "#E2E8F0", onAccent: "#E2E8F0", ink: "#0F172A", soft: "#475569", line: "#CBD5E1", nameSize: 19, sectionSize: 9.5, upper: true, chipRadius: 3 },
  tech: { accentSoft: "#D1FAE5", onAccent: "#D1FAE5", ink: "#111827", soft: "#4B5563", line: "#A7F3D0", nameSize: 22, sectionSize: 11, upper: false, chipRadius: 3 },
};

/** Spacing in points per density. */
const DENSITY = {
  compact: { top: 30, body: 9, small: 8.5, role: 10, lineGap: 1, sectionGap: 10, afterHeading: 5, itemGap: 6, bulletGap: 1, chipH: 14 },
  normal: { top: 36, body: 9.5, small: 9, role: 10.5, lineGap: 1.5, sectionGap: 15, afterHeading: 7, itemGap: 9, bulletGap: 2, chipH: 16 },
  airy: { top: 42, body: 9.6, small: 9, role: 10.5, lineGap: 2, sectionGap: 18, afterHeading: 8, itemGap: 11, bulletGap: 2.5, chipH: 16 },
} as const;

/** Single-column, ATS-friendly resume PDF in the chosen template. Resolves with the file bytes. */
/**
 * Renders the resume to PDF. `watermark` stamps a faint diagonal "PREVIEW" on every page: the
 * free in-app preview gets it, paid downloads and emailed applications don't.
 */
export function resumePdf(r: TailoredResume, templateId?: string, { watermark = false }: { watermark?: boolean } = {}): Promise<Buffer> {
  const tpl = templateById(templateId);
  const t = THEMES[tpl.id];
  const D = DENSITY[tpl.density];
  const fonts = FONTS[tpl.font];
  const embedded = tpl.font === "Poppins";
  const accent = tpl.accent;
  const accentText = accent === t.ink ? t.soft : accent;
  // Standard PDF fonts can't draw characters outside Latin-1 (e.g. ₹); spell them out.
  const txt = (s: string) =>
    embedded ? s : s.replace(/₹\s?/g, "Rs. ").replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ–—‘’“”•…]/g, "");

  const MARGIN = 44;
  const STRIP = 9;
  const L = MARGIN + (tpl.strip ? 8 : 0);

  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 0, left: L, right: MARGIN, bottom: MARGIN },
    font: embedded ? fonts.R : undefined,
    info: { Title: `${r.name} - Resume`, Author: r.name },
    // Keep pages in memory so the preview watermark can be drawn over each one at the end.
    bufferPages: watermark,
  });
  for (const [key, file] of Object.entries(fonts)) doc.registerFont(key, file);

  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));

  const PW = doc.page.width;
  const W = PW - L - MARGIN;

  // Decorative edge strip on every page (graphics only; text stays in one column).
  const drawStrip = () => {
    if (!tpl.strip) return;
    doc.save();
    doc.rect(0, 0, STRIP, doc.page.height).fill(accent);
    doc.restore();
  };
  drawStrip();
  doc.on("pageAdded", drawStrip);

  const title = r.headline || r.targetRole;
  const contactItems = [
    r.email,
    r.phone,
    r.location,
    r.linkedin && r.linkedin.replace(/^https?:\/\/(www\.)?/, ""),
    r.website && r.website.replace(/^https?:\/\//, ""),
  ].filter(Boolean) as string[];
  const contact = contactItems.join("  |  ");

  // ---------- Header ----------
  const top = D.top;
  switch (tpl.header) {
    case "band": {
      doc.font("B").fontSize(t.nameSize);
      const nameH = doc.heightOfString(txt(r.name), { width: W });
      doc.font("M").fontSize(12);
      const titleH = title ? doc.heightOfString(txt(title), { width: W }) : 0;
      const bandH = 28 + nameH + titleH + 18;
      doc.rect(0, 0, PW, bandH).fill(accent);
      doc.font("B").fontSize(t.nameSize).fillColor("#FFFFFF").text(txt(r.name), L, 28, { width: W });
      if (title) doc.font("M").fontSize(12).fillColor(t.onAccent).text(txt(title), L, doc.y, { width: W });
      doc.font("R").fontSize(9).fillColor(t.soft).text(txt(contact), L, bandH + 10, { width: W, lineGap: 1.5 });
      break;
    }
    case "split": {
      // Name and title on the left; contact details right-aligned on the same block, one per line.
      const leftW = W * 0.6;
      const rightW = W * 0.4;
      doc.font("B").fontSize(t.nameSize).fillColor(t.ink).text(txt(r.name), L, top, { width: leftW });
      if (title) doc.font("M").fontSize(tpl.density === "compact" ? 10.5 : 12).fillColor(accentText).text(txt(title), L, doc.y, { width: leftW });
      const leftBottom = doc.y;
      doc.font("R").fontSize(tpl.density === "compact" ? 8.5 : 9).fillColor(t.soft);
      doc.y = top + 3;
      for (const c of contactItems) doc.text(txt(c), L + leftW, doc.y, { width: rightW, align: "right", lineGap: 1 });
      const y = Math.max(leftBottom, doc.y) + 6;
      doc.moveTo(L, y).lineTo(L + W, y).lineWidth(1.5).strokeColor(accent).stroke();
      doc.y = y + 2;
      break;
    }
    case "boxed": {
      const pad = 14;
      const innerW = W - pad * 2;
      doc.font("B").fontSize(t.nameSize);
      const nameH = doc.heightOfString(txt(r.name), { width: innerW });
      doc.font("M").fontSize(11.5);
      const titleH = title ? doc.heightOfString(txt(title), { width: innerW }) : 0;
      doc.font("R").fontSize(9);
      const contactH = doc.heightOfString(txt(contact), { width: innerW, lineGap: 1.5 });
      const boxTop = 28;
      const boxH = pad + nameH + titleH + 4 + contactH + pad - 4;
      doc.roundedRect(L, boxTop, W, boxH, 8).fill(t.accentSoft);
      doc.roundedRect(L, boxTop, W, boxH, 8).lineWidth(1).strokeColor(accent).stroke();
      doc.font("B").fontSize(t.nameSize).fillColor(t.ink).text(txt(r.name), L + pad, boxTop + pad - 2, { width: innerW });
      if (title) doc.font("M").fontSize(11.5).fillColor(accent).text(txt(title), L + pad, doc.y, { width: innerW });
      doc.font("R").fontSize(9).fillColor(t.soft).text(txt(contact), L + pad, doc.y + 4, { width: innerW, lineGap: 1.5 });
      doc.y = boxTop + boxH;
      break;
    }
    default: {
      // plain, centered and stripe
      const align = tpl.header === "centered" ? "center" : "left";
      if (tpl.header === "stripe") doc.rect(0, 0, PW, 6).fill(accent);
      doc.font("B").fontSize(t.nameSize).fillColor(t.ink).text(txt(r.name), L, top, { width: W, align });
      if (title) doc.font("M").fontSize(12).fillColor(accentText).text(txt(title), L, doc.y, { width: W, align });
      doc.font("R").fontSize(9).fillColor(t.soft).text(txt(contact), L, doc.y + 3, { width: W, align, lineGap: 1.5 });
      if (tpl.header === "centered" && tpl.heading === "plain") {
        // A short ornament line separates a line-free header from the body.
        const y = doc.y + 8;
        doc.moveTo(PW / 2 - 24, y).lineTo(PW / 2 + 24, y).lineWidth(1.2).strokeColor(accent).stroke();
        doc.y = y;
      }
    }
  }

  const ensure = (h: number) => {
    if (doc.y + h > doc.page.height - MARGIN) {
      doc.addPage();
      doc.y = MARGIN;
    }
  };

  const section = (name: string) => {
    ensure(60);
    doc.y += D.sectionGap;
    const label = t.upper ? name.toUpperCase() : name;
    doc.font("B").fontSize(t.sectionSize);
    const h = doc.currentLineHeight();
    const y = doc.y;
    switch (tpl.heading) {
      case "fill": {
        const boxH = h + 5;
        doc.roundedRect(L, y, W, boxH, 4).fill(t.accentSoft);
        doc.fillColor(accentText === t.soft ? t.ink : accentText).text(label, L + 8, y + (embedded ? 3 : 3.5), { width: W - 16, lineBreak: false });
        doc.y = y + boxH + D.afterHeading;
        break;
      }
      case "bar": {
        const barH = t.sectionSize + 1;
        doc.rect(L, y + (h - barH) / 2 - (embedded ? 0.5 : 1), 4, barH).fill(accent);
        doc.fillColor(t.ink).text(label, L + 11, y, { width: W - 11, lineBreak: false });
        doc.y = y + h + D.afterHeading - 2;
        break;
      }
      case "plain": {
        const center = tpl.header === "centered";
        doc.fillColor(accentText).text(label, L, y, { width: W, align: center ? "center" : "left", lineBreak: false });
        doc.y = y + h + D.afterHeading - 3;
        break;
      }
      case "double": {
        doc.fillColor(accentText).text(label, L, y, { width: W, lineBreak: false });
        const ry = y + h + 1;
        doc.moveTo(L, ry).lineTo(L + W, ry).lineWidth(1.6).strokeColor(accent).stroke();
        doc.moveTo(L, ry + 2.8).lineTo(L + W, ry + 2.8).lineWidth(0.5).strokeColor(accent).stroke();
        doc.y = ry + 2.8 + D.afterHeading - 1;
        break;
      }
      default: {
        doc.fillColor(accentText).text(label, L, y, { width: W, lineBreak: false });
        const ry = y + h + 1;
        doc.moveTo(L, ry).lineTo(L + W, ry).lineWidth(0.8).strokeColor(t.line).stroke();
        doc.y = ry + D.afterHeading - 1;
      }
    }
    doc.x = L;
  };

  const bullet = (text: string) => {
    ensure(20);
    doc.font("R").fontSize(D.body);
    const y = doc.y;
    // Vertical middle of the x-height on the first line.
    const cy = y + D.body * (embedded ? 0.68 : 0.45);
    if (tpl.bullet === "dash") doc.rect(L + 0.5, cy - 0.6, 5, 1.2).fill(accent);
    else if (tpl.bullet === "square") doc.rect(L + 1.2, cy - 1.6, 3.2, 3.2).fill(accent);
    else doc.circle(L + 3, cy, 1.6).fill(accent);
    doc.font("R").fontSize(D.body).fillColor(t.ink).text(txt(text), L + 11, y, { width: W - 11, lineGap: D.lineGap });
    doc.y += D.bulletGap;
  };

  const dated = (left: string, right: string, size: number) => {
    ensure(30);
    const y = doc.y;
    doc.font("SB").fontSize(size).fillColor(t.ink).text(txt(left), L, y, { width: W - 130 });
    const after = doc.y;
    if (right) doc.font("R").fontSize(D.small).fillColor(t.soft).text(txt(right), L + W - 130, y + 1, { width: 130, align: "right" });
    doc.y = after;
  };

  // ---------- Body ----------
  if (r.summary) {
    section("Summary");
    doc.font("R").fontSize(D.body + 0.3).fillColor(t.ink).text(txt(r.summary), L, doc.y, { width: W, lineGap: D.lineGap + 1 });
  }

  if (r.matchedSkills.length || r.otherSkills.length) {
    section("Skills");
    if (tpl.chips) {
      // Skills this job asks for come first, as highlighted tags.
      const chipH = D.chipH;
      const radius = Math.min(t.chipRadius, chipH / 2);
      let x = L;
      let y = doc.y;
      const chip = (label: string, strong: boolean) => {
        doc.font(strong ? "SB" : "R").fontSize(D.small);
        const w = doc.widthOfString(label) + 14;
        if (x + w > L + W) {
          x = L;
          y += chipH + 4;
        }
        if (strong) doc.roundedRect(x, y, w, chipH, radius).fill(t.accentSoft);
        else doc.roundedRect(x, y, w, chipH, radius).lineWidth(0.6).strokeColor(t.line).stroke();
        doc.fillColor(strong ? accent : t.soft).text(label, x + 7, y + (chipH - D.small) / 2 - (embedded ? 0 : -0.5), { lineBreak: false });
        x += w + 6;
      };
      r.matchedSkills.forEach((s) => chip(s, true));
      r.otherSkills.forEach((s) => chip(s, false));
      doc.x = L;
      doc.y = y + chipH + 4;
    } else {
      doc.font("R").fontSize(D.body + 0.3).fillColor(t.ink).text(txt([...r.matchedSkills, ...r.otherSkills].join(", ")), L, doc.y, { width: W, lineGap: D.lineGap + 0.5 });
    }
  }

  const experienceSection = () => {
    if (r.experience.length) {
      section("Experience");
      r.experience.forEach((e, i) => {
        if (i) doc.y += D.itemGap;
        dated(e.role, [e.start, e.end].filter(Boolean).join(" – "), D.role);
        if (e.company) doc.font("M").fontSize(D.body).fillColor(accentText).text(txt(e.company), L, doc.y, { width: W });
        doc.y += 2;
        e.bullets.filter(Boolean).forEach((b) => bullet(b));
      });
    }
  };
  const projectsSection = () => {
    if (r.projects.length) {
      section("Projects");
      r.projects.forEach((p, i) => {
        if (i) doc.y += D.itemGap - 2;
        ensure(36);
        doc.font("SB").fontSize(D.role - 0.5).fillColor(t.ink).text(txt(p.name), L, doc.y, { width: W, continued: Boolean(p.tech) });
        if (p.tech) doc.font("R").fontSize(D.small).fillColor(t.soft).text(txt(`  |  ${p.tech}`));
        if (p.description) doc.font("R").fontSize(D.body).fillColor(t.ink).text(txt(p.description), L, doc.y, { width: W, lineGap: D.lineGap });
      });
    }
  };
  const educationSection = () => {
    if (r.education.length) {
      section("Education");
      r.education.forEach((ed, i) => {
        if (i) doc.y += D.itemGap - 3;
        dated(ed.degree, ed.year, D.role - 0.5);
        const line = [ed.school, ed.score].filter(Boolean).join("  |  ");
        if (line) doc.font("R").fontSize(D.body).fillColor(t.soft).text(txt(line), L, doc.y, { width: W });
      });
    }
  };
  // Students lead with their course, freshers with what they've built; everyone else with work history.
  const order =
    r.careerStage === "STUDENT"
      ? [educationSection, projectsSection, experienceSection]
      : r.careerStage === "FRESHER"
        ? [projectsSection, educationSection, experienceSection]
        : [experienceSection, projectsSection, educationSection];
  order.forEach((draw) => draw());

  if (r.certifications.length) {
    section("Certifications");
    r.certifications.forEach((c) => bullet(c));
  }

  if (watermark) {
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const { width, height } = doc.page;
      doc.save();
      doc.rotate(-35, { origin: [width / 2, height / 2] });
      doc.font(fonts.B).fontSize(96).fillColor("#64748b").fillOpacity(0.13);
      doc.text("PREVIEW", 0, height / 2 - 48, { width, align: "center", lineBreak: false });
      doc.restore();
    }
  }

  doc.end();
  return done;
}

export function resumeFileName(name: string) {
  return `${name.trim().replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") || "Resume"}_Resume.pdf`;
}
