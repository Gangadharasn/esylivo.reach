// Resume layouts. All are single-column with standard section headings and real text
// (no tables, images or text in graphics), so applicant tracking systems can parse them.
// The layout fields below drive both the PDF renderer and the thumbnails in the picker.

/** How the name/contact block at the top is drawn. */
export type HeaderStyle =
  | "plain" // left-aligned name, title and contact line
  | "centered" // everything centred
  | "stripe" // thin colour bar across the top edge, then a plain header
  | "band" // name on a full-width colour band
  | "split" // name + title on the left, contact details right-aligned beside them
  | "boxed"; // name, title and contact inside a tinted rounded box

/** How section headings ("EXPERIENCE", ...) are drawn. */
export type HeadingStyle =
  | "rule" // heading with a thin line underneath
  | "double" // heading over a thick + thin rule
  | "bar" // small solid accent block to the left of the heading
  | "fill" // heading on a tinted full-width background
  | "plain"; // bold accent text only

export type BulletStyle = "dot" | "dash" | "square";
export type Density = "compact" | "normal" | "airy";

type TemplateSpec = {
  id: string;
  name: string;
  description: string;
  accent: string;
  font: "Poppins" | "Times" | "Helvetica";
  header: HeaderStyle;
  heading: HeadingStyle;
  bullet: BulletStyle;
  density: Density;
  /** Highlighted tags for skills; otherwise a plain comma list. */
  chips: boolean;
  /** Thin accent strip down the left edge of every page. */
  strip: boolean;
};

export const RESUME_TEMPLATES = [
  {
    id: "modern",
    name: "Modern",
    description: "Violet top stripe and highlighted skill tags. Great for tech roles.",
    accent: "#6D28D9",
    font: "Poppins",
    header: "stripe",
    heading: "rule",
    bullet: "dot",
    density: "normal",
    chips: true,
    strip: false,
  },
  {
    id: "classic",
    name: "Classic",
    description: "Serif, centred header, black and white. Safe for any company.",
    accent: "#111827",
    font: "Times",
    header: "centered",
    heading: "rule",
    bullet: "dot",
    density: "normal",
    chips: false,
    strip: false,
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Clean Helvetica, no lines, lots of white space. Easy to skim.",
    accent: "#334155",
    font: "Helvetica",
    header: "plain",
    heading: "plain",
    bullet: "dash",
    density: "airy",
    chips: false,
    strip: false,
  },
  {
    id: "bold",
    name: "Bold",
    description: "Teal name banner that stands out when printed.",
    accent: "#0F766E",
    font: "Poppins",
    header: "band",
    heading: "rule",
    bullet: "dot",
    density: "normal",
    chips: true,
    strip: false,
  },
  {
    id: "executive",
    name: "Executive",
    description: "Navy serif with contact details on the right and double rules. For senior roles.",
    accent: "#1E3A8A",
    font: "Times",
    header: "split",
    heading: "double",
    bullet: "square",
    density: "normal",
    chips: false,
    strip: false,
  },
  {
    id: "elegant",
    name: "Elegant",
    description: "Burgundy, centred and airy with understated headings. Good for design and HR.",
    accent: "#9F1239",
    font: "Poppins",
    header: "centered",
    heading: "plain",
    bullet: "dash",
    density: "airy",
    chips: false,
    strip: false,
  },
  {
    id: "corporate",
    name: "Corporate",
    description: "Blue header band and shaded section titles. Polished for banks and consulting.",
    accent: "#1D4ED8",
    font: "Helvetica",
    header: "band",
    heading: "fill",
    bullet: "square",
    density: "normal",
    chips: false,
    strip: false,
  },
  {
    id: "creative",
    name: "Creative",
    description: "Coral edge strip, bar headings and skill tags. For marketing and startups.",
    accent: "#EA580C",
    font: "Poppins",
    header: "plain",
    heading: "bar",
    bullet: "dot",
    density: "normal",
    chips: true,
    strip: true,
  },
  {
    id: "compact",
    name: "Compact",
    description: "Dense one-page layout that fits lots of projects. Ideal for freshers.",
    accent: "#475569",
    font: "Helvetica",
    header: "split",
    heading: "fill",
    bullet: "dash",
    density: "compact",
    chips: false,
    strip: false,
  },
  {
    id: "tech",
    name: "Tech",
    description: "Emerald boxed header, bar headings and skill tags. For engineers.",
    accent: "#047857",
    font: "Poppins",
    header: "boxed",
    heading: "bar",
    bullet: "square",
    density: "normal",
    chips: true,
    strip: false,
  },
] as const satisfies readonly TemplateSpec[];

export type ResumeTemplate = (typeof RESUME_TEMPLATES)[number];
export type ResumeTemplateId = ResumeTemplate["id"];

export function templateById(id: string | null | undefined): ResumeTemplate {
  return RESUME_TEMPLATES.find((t) => t.id === id) ?? RESUME_TEMPLATES[0];
}
