/** Fields a student can target and an expert can coach. Keywords feed the resume scorer. */
export const FIELDS = [
  {
    slug: "software",
    label: "Software engineering",
    keywords: ["data structures", "algorithms", "java", "python", "c++", "javascript", "react", "node", "sql", "git", "rest api", "system design", "docker", "aws", "testing", "linux"],
  },
  {
    slug: "data",
    label: "Data and analytics",
    keywords: ["python", "sql", "excel", "power bi", "tableau", "pandas", "statistics", "machine learning", "regression", "dashboard", "a/b testing", "data cleaning", "visualization", "r"],
  },
  {
    slug: "product",
    label: "Product management",
    keywords: ["roadmap", "user research", "prd", "metrics", "a/b testing", "stakeholder", "prioritization", "wireframe", "sql", "go-to-market", "kpi", "jira", "analytics", "customer"],
  },
  {
    slug: "design",
    label: "UI and UX design",
    keywords: ["figma", "user research", "wireframe", "prototype", "usability testing", "design system", "accessibility", "interaction design", "visual design", "persona", "portfolio", "adobe"],
  },
  {
    slug: "finance",
    label: "Finance and banking",
    keywords: ["financial modelling", "valuation", "excel", "dcf", "accounting", "equity research", "financial statements", "cfa", "bloomberg", "risk", "investment", "budgeting", "ratio analysis"],
  },
  {
    slug: "consulting",
    label: "Consulting and strategy",
    keywords: ["case", "market sizing", "strategy", "stakeholder", "excel", "powerpoint", "research", "client", "framework", "analysis", "presentation", "recommendation", "competitive"],
  },
  {
    slug: "marketing",
    label: "Marketing and growth",
    keywords: ["seo", "content", "social media", "campaign", "google analytics", "brand", "copywriting", "email marketing", "performance marketing", "crm", "market research", "engagement", "conversion"],
  },
  {
    slug: "core",
    label: "Core engineering",
    keywords: ["autocad", "solidworks", "matlab", "ansys", "design", "manufacturing", "quality", "six sigma", "plc", "project", "simulation", "cad", "testing", "safety"],
  },
  {
    slug: "hr",
    label: "HR and operations",
    keywords: ["recruitment", "onboarding", "employee engagement", "hris", "payroll", "excel", "operations", "process improvement", "vendor", "compliance", "training", "communication", "supply chain"],
  },
] as const;

export type FieldSlug = (typeof FIELDS)[number]["slug"];
export const FIELD_SLUGS = FIELDS.map((f) => f.slug) as [FieldSlug, ...FieldSlug[]];

export function fieldLabel(slug: string) {
  return FIELDS.find((f) => f.slug === slug)?.label ?? slug;
}

export const PLATFORM_FEE_RATE = 0.1;

/** Platform fee in minor units, rounded to a whole rupee or dollar. */
export function platformFee(priceMinor: number) {
  return Math.round((priceMinor * PLATFORM_FEE_RATE) / 100) * 100;
}
export const FREE_ANALYSES_PER_30_DAYS = 5;
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const BOOKING_LEAD_HOURS = 12;
export const BOOKING_WINDOW_DAYS = 14;
export const PAYMENT_HOLD_MINUTES = 15;
export const CANCEL_CUTOFF_HOURS = 24;

export const BOOKING_STATUS = {
  AWAITING_PAYMENT: "Awaiting payment",
  PENDING: "Waiting for expert",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
} as const;
export type BookingStatus = keyof typeof BOOKING_STATUS;

export function scoreBand(score: number) {
  if (score >= 75) return { key: "high", label: "Strong" } as const;
  if (score >= 50) return { key: "mid", label: "Fair" } as const;
  return { key: "low", label: "Needs work" } as const;
}
