import { FIELDS, type FieldSlug } from "../domain";

export type Fix = { priority: "high" | "medium" | "low"; title: string; detail: string };
export type Analysis = {
  score: number;
  impact: number;
  structure: number;
  keywords: number;
  wordCount: number;
  fixes: Fix[];
  found: string[];
  missing: string[];
};

const ACTION_VERBS = [
  "led", "built", "designed", "developed", "created", "launched", "implemented", "improved", "increased", "reduced",
  "managed", "organised", "organized", "automated", "optimised", "optimized", "analysed", "analyzed", "conducted",
  "coordinated", "delivered", "achieved", "won", "drove", "spearheaded", "established", "streamlined", "researched",
  "presented", "mentored", "trained", "negotiated", "deployed", "engineered", "architected", "authored", "secured",
  "generated", "grew", "boosted", "cut", "initiated", "executed", "planned", "programmed", "modelled", "modeled",
  "published", "collaborated", "resolved", "shipped", "tested", "validated", "evaluated",
];
const WEAK_PHRASES = ["responsible for", "worked on", "helped with", "helped in", "hardworking", "hard working", "team player", "go-getter", "various tasks", "duties included"];

const SECTIONS: { key: string; label: string; pattern: RegExp; essential: boolean }[] = [
  { key: "education", label: "Education", pattern: /\b(education|academic(s| background| qualifications)?)\b/i, essential: true },
  { key: "experience", label: "Experience or internships", pattern: /\b(experience|internships?|work history|employment)\b/i, essential: true },
  { key: "projects", label: "Projects", pattern: /\b(projects?|academic projects|personal projects)\b/i, essential: true },
  { key: "skills", label: "Skills", pattern: /\b(skills|technical skills|tools|technologies|competencies)\b/i, essential: true },
  { key: "achievements", label: "Achievements or certifications", pattern: /\b(achievements|awards|honou?rs|certifications?|accomplishments)\b/i, essential: false },
  { key: "activities", label: "Positions of responsibility or activities", pattern: /\b(positions? of responsibility|extra[- ]?curricular|activities|leadership|volunteer(ing)?)\b/i, essential: false },
];

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function bulletLines(text: string) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const marked = lines.filter((l) => /^([•●▪◦‣\-*–]|\d+[.)])\s+/.test(l)).map((l) => l.replace(/^([•●▪◦‣\-*–]|\d+[.)])\s+/, ""));
  if (marked.length >= 3) return marked;
  // PDFs often lose bullet glyphs: fall back to sentence-like lines of 6+ words.
  return lines.filter((l) => l.split(/\s+/).length >= 6 && !/:$/.test(l));
}

export function analyzeResume(raw: string, field: FieldSlug): Analysis {
  const text = raw.replace(/ /g, " ");
  const lower = text.toLowerCase();
  const words = lower.match(/[a-z0-9+#./%₹$-]+/g) ?? [];
  const wordCount = words.length;
  const fixes: (Fix & { weight: number })[] = [];

  // ---- Impact: what the bullets say
  const bullets = bulletLines(text);
  const startsWithVerb = bullets.filter((b) => ACTION_VERBS.includes(b.toLowerCase().split(/\s+/)[0]!.replace(/[^a-z]/g, "")));
  // Years (1900 to 2099) are dates, not results, so strip them before looking for numbers.
  const quantified = bullets.filter((b) =>
    /(\d+(\.\d+)?\s?(%|x|\+|k|lpa|cr|lakh|users|students|members|hours|days|weeks|months)|[₹$€£]\s?\d|\b\d{2,}\b)/i.test(b.replace(/\b(19|20)\d{2}\b/g, "")),
  );
  const verbRatio = bullets.length ? startsWithVerb.length / bullets.length : 0;
  const quantRatio = bullets.length ? quantified.length / bullets.length : 0;
  const weakHits = WEAK_PHRASES.filter((p) => lower.includes(p));
  const pronouns = (lower.match(/\b(i|me|my|myself)\b/g) ?? []).length;

  let impact = 20 + Math.min(1, verbRatio / 0.7) * 40 + Math.min(1, quantRatio / 0.5) * 40;
  impact -= Math.min(15, weakHits.length * 5);
  impact -= Math.min(10, pronouns * 2);
  if (bullets.length < 4) impact = Math.min(impact, 45);

  if (quantRatio < 0.5) {
    const need = Math.max(1, Math.ceil(bullets.length * 0.5) - quantified.length);
    fixes.push({
      priority: quantRatio < 0.2 ? "high" : "medium",
      title: "Add numbers to your results",
      detail: `Only ${quantified.length} of ${bullets.length} bullet points show a number. Add a figure to at least ${need} more, such as users reached, time saved or rank achieved.`,
      weight: 30 * (1 - quantRatio / 0.5),
    });
  }
  if (verbRatio < 0.7 && bullets.length > 0) {
    fixes.push({
      priority: verbRatio < 0.4 ? "high" : "medium",
      title: "Start each point with an action verb",
      detail: `${bullets.length - startsWithVerb.length} bullet points open without a verb. Lead with what you did: built, led, analysed, launched.`,
      weight: 25 * (1 - verbRatio / 0.7),
    });
  }
  if (weakHits.length) {
    fixes.push({
      priority: "medium",
      title: "Replace vague phrases",
      detail: `Swap "${weakHits.slice(0, 3).join('", "')}" for the specific thing you did and its result.`,
      weight: 8 * weakHits.length,
    });
  }
  if (pronouns > 2) {
    fixes.push({
      priority: "low",
      title: "Drop first-person words",
      detail: `"I", "me" and "my" appear ${pronouns} times. Resumes read better in implied first person.`,
      weight: 5,
    });
  }

  // ---- Structure: sections, contact, length
  const present = SECTIONS.filter((s) => s.pattern.test(text));
  const missingEssential = SECTIONS.filter((s) => s.essential && !present.includes(s));
  const email = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  // Any run of 10 to 13 digits, allowing spaces, dashes, dots and brackets between them (+91 91234 56789, (415) 555-0134).
  const phone = (text.match(/\+?\(?\d[\d\s().-]{8,20}\d/g) ?? []).some((m) => {
    const digits = m.replace(/\D/g, "").length;
    return digits >= 10 && digits <= 13;
  });
  const linkedin = /linkedin\.com\/in\//i.test(text);
  const portfolio = /(github\.com|behance\.net|dribbble\.com|kaggle\.com|portfolio|\.dev\b|\.me\b)/i.test(text);
  const hasDates = /\b(19|20)\d{2}\b/.test(text);

  let structure = 0;
  structure += (present.filter((s) => s.essential).length / 4) * 50;
  structure += present.some((s) => !s.essential) ? 10 : 0;
  structure += (email ? 8 : 0) + (phone ? 7 : 0) + (linkedin ? 5 : 0) + (portfolio ? 5 : 0);
  structure += hasDates ? 5 : 0;
  const lengthOk = wordCount >= 300 && wordCount <= 850;
  structure += lengthOk ? 10 : wordCount < 300 ? Math.max(0, (wordCount / 300) * 10) : 4;

  for (const s of missingEssential) {
    fixes.push({ priority: "high", title: `Add a ${s.label.toLowerCase()} section`, detail: `Recruiters scan for a clear "${s.label}" heading. Without it, screening software may miss what you have done.`, weight: 14 });
  }
  if (!email || !phone) {
    fixes.push({ priority: "high", title: "Add your contact details", detail: `Missing ${[!email && "an email address", !phone && "a phone number"].filter(Boolean).join(" and ")} at the top of the page.`, weight: 12 });
  }
  if (!linkedin) {
    fixes.push({ priority: "low", title: "Link your LinkedIn profile", detail: "Add a linkedin.com/in/ link next to your email so recruiters can check your profile.", weight: 4 });
  }
  if (!portfolio && (field === "software" || field === "data" || field === "design")) {
    fixes.push({ priority: "medium", title: "Show your work", detail: "Add a GitHub, Kaggle, Behance or portfolio link. For this field it is often the first thing a reviewer opens.", weight: 6 });
  }
  if (wordCount < 300) {
    fixes.push({ priority: "medium", title: "Say more about what you did", detail: `At ${wordCount} words the page looks thin. Aim for 400 to 700 words on one page.`, weight: 8 });
  } else if (wordCount > 850) {
    fixes.push({ priority: "medium", title: "Trim to one page", detail: `At ${wordCount} words it likely runs past one page. Cut older or less relevant points.`, weight: 6 });
  }

  // ---- Keywords for the target field
  const fieldDef = FIELDS.find((f) => f.slug === field) ?? FIELDS[0];
  const found: string[] = [];
  const missing: string[] = [];
  for (const k of fieldDef.keywords) {
    const re = new RegExp(`(^|[^a-z0-9])${escapeRe(k)}([^a-z0-9]|$)`, "i");
    (re.test(lower) ? found : missing).push(k);
  }
  const target = Math.min(10, fieldDef.keywords.length);
  const keywords = clamp((found.length / target) * 100);
  if (keywords < 75) {
    fixes.push({
      priority: keywords < 40 ? "high" : "medium",
      title: `Add ${fieldDef.label.toLowerCase()} keywords you can back up`,
      detail: `Screening software looks for terms such as ${missing.slice(0, 4).join(", ")}. Add the ones you have really used, inside your project and experience points.`,
      weight: (75 - keywords) / 2,
    });
  }

  const s = { impact: clamp(impact), structure: clamp(structure), keywords };
  let score = clamp(s.impact * 0.4 + s.structure * 0.35 + s.keywords * 0.25);
  // A resume with a high-priority problem left is never labelled "Strong" (75+).
  if (fixes.some((f) => f.priority === "high")) score = Math.min(score, 74);
  const order = { high: 0, medium: 1, low: 2 } as const;
  const sorted = fixes
    .sort((a, b) => order[a.priority] - order[b.priority] || b.weight - a.weight)
    .map((f): Fix => ({ priority: f.priority, title: f.title, detail: f.detail }));

  return { score, ...s, wordCount, fixes: sorted, found, missing };
}
