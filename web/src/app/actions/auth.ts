"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";
import { FIELD_SLUGS } from "@/lib/domain";
import { envLimit, rateLimit } from "@/lib/rate-limit";

export type FormState = { error?: string; fieldErrors?: Record<string, string[] | undefined>; values?: Record<string, string> } | undefined;

const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);
const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[a-zA-Z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/dashboard";
}

/**
 * The client IP, or null when it cannot be trusted. X-Forwarded-For is set by the client unless a proxy
 * overwrites it, so it is only read when TRUST_PROXY=1 says one does (Vercel, Nginx, a load balancer).
 * The proxy appends the address it saw, so the last entry is the one it vouches for.
 */
async function clientIp() {
  if (process.env.TRUST_PROXY !== "1") return null;
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || null;
}

/*
 * Every login and sign-up runs bcrypt at cost 12, which is deliberately slow (a few hundred milliseconds of CPU).
 * Per-account and per-address limits stop guessing one password, but a botnet spraying many emails from many
 * addresses passes both. The site-wide budget below bounds the total hashing work, and so the server bill,
 * whatever the attacker does. Raise it with LOGIN_GLOBAL_PER_MIN / SIGNUP_GLOBAL_PER_MIN as real traffic grows.
 */
const MINUTE = 60 * 1000;
const loginBudget = () => envLimit("LOGIN_GLOBAL_PER_MIN", 60);
const signupBudget = () => envLimit("SIGNUP_GLOBAL_PER_MIN", 20);

/** Null when the sign-up may go ahead, otherwise the message to show. */
async function signupBlocked() {
  if (!rateLimit("signup:global", signupBudget(), MINUTE).ok) return "Sign-ups are busy right now. Try again in a minute.";
  const ip = await clientIp();
  if (ip && !rateLimit(`signup:${ip}`, 10, 60 * MINUTE).ok) return "Too many sign-ups from this network. Try again later.";
  return null;
}

function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: unknown }).code === "P2002";
}

const studentSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email,
  password,
  college: z.string().trim().max(120).optional().or(z.literal("")),
  gradYear: z.coerce.number().int().min(2020).max(2035).optional().or(z.literal("").transform(() => undefined)),
  field: z.enum(FIELD_SLUGS, { message: "Pick the field you are aiming for." }),
});

/** Two quick submits can both pass the "exists" check; the unique index catches the second. */
async function createUser(args: Parameters<typeof db.user.create>[0]) {
  try {
    return await db.user.create(args);
  } catch (e) {
    if (isUniqueViolation(e)) return null;
    throw e;
  }
}

export async function signupStudent(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = studentSchema.safeParse(raw);
  const values = { name: raw.name ?? "", email: raw.email ?? "", college: raw.college ?? "", gradYear: raw.gradYear ?? "", field: raw.field ?? "" };
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  const blocked = await signupBlocked();
  if (blocked) return { error: blocked, values };

  const exists = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { fieldErrors: { email: ["An account with this email already exists. Log in instead."] }, values };

  const user = await createUser({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
      role: "STUDENT",
      college: parsed.data.college || null,
      gradYear: parsed.data.gradYear ?? null,
      field: parsed.data.field,
    },
  });
  if (!user) return { fieldErrors: { email: ["An account with this email already exists. Log in instead."] }, values };
  await createSession({ userId: user.id, role: "STUDENT" });
  redirect(safeNext(formData.get("next")));
}

const expertSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email,
  password,
  title: z.string().trim().min(2, "Enter your current role.").max(80),
  company: z.string().trim().min(2, "Describe where you work.").max(80),
  yearsExp: z.coerce.number().int().min(1, "You need at least a year of experience.").max(50),
  fields: z.array(z.enum(FIELD_SLUGS)).min(1, "Pick at least one field.").max(3, "Pick up to three fields."),
  price: z.coerce.number().int().min(1, "Set a price.").max(100000),
  currency: z.enum(["INR", "USD"]),
  durationMin: z.coerce.number().refine((v) => [30, 45, 60].includes(v), "Pick a session length."),
  bio: z.string().trim().min(40, "Write at least 40 characters about how you help.").max(800),
  linkedinUrl: z.string().trim().url("Enter a full LinkedIn URL.").refine((u) => /^https:\/\/(www\.)?linkedin\.com\//.test(u), "Use your linkedin.com profile link."),
});

export async function signupExpert(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const input = { ...raw, fields: formData.getAll("fields").map(String) };
  const values = Object.fromEntries(Object.entries(raw).filter(([k]) => k !== "password"));
  const parsed = expertSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  const blocked = await signupBlocked();
  if (blocked) return { error: blocked, values };

  const d = parsed.data;
  const exists = await db.user.findUnique({ where: { email: d.email } });
  if (exists) return { fieldErrors: { email: ["An account with this email already exists. Log in instead."] }, values };

  const user = await createUser({
    data: {
      name: d.name,
      email: d.email,
      passwordHash: await bcrypt.hash(d.password, 12),
      role: "EXPERT",
      expertProfile: {
        create: {
          title: d.title,
          company: d.company,
          yearsExp: d.yearsExp,
          fields: d.fields.join(","),
          skills: "",
          price: d.price * 100,
          currency: d.currency,
          durationMin: d.durationMin,
          bio: d.bio,
          linkedinUrl: d.linkedinUrl,
          status: "PENDING",
          availability: {
            create: [1, 3, 5].map((weekday) => ({ weekday, startMin: 18 * 60, endMin: 21 * 60 })),
          },
        },
      },
    },
  });
  if (!user) return { fieldErrors: { email: ["An account with this email already exists. Log in instead."] }, values };
  await createSession({ userId: user.id, role: "EXPERT" });
  redirect("/dashboard");
}

const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const values = { email: raw.email ?? "" };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  // Site-wide budget first: it caps total bcrypt work, and checking it before the per-account limit means a
  // flood of made-up emails cannot fill the limiter with keys either.
  const global = rateLimit("login:global", loginBudget(), MINUTE);
  if (!global.ok) return { error: "Sign-in is busy right now. Try again in a minute.", values };

  // Per address when known, then per account whatever the source, so rotating addresses cannot buy more guesses.
  const ip = await clientIp();
  const perIp = ip ? rateLimit(`login-ip:${ip}`, 40, 15 * MINUTE) : global;
  const limit = perIp.ok ? rateLimit(`login:${parsed.data.email}`, 10, 15 * MINUTE) : perIp;
  if (!limit.ok) return { error: `Too many attempts. Try again in ${Math.ceil(limit.retryInS / 60)} minutes.`, values };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // Compare against a dummy hash when the user is missing so response time does not reveal which emails exist.
  const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5D0sP3Q8KJpWl8m3cF7m2eYV1pQ6m1e");
  if (!user || !ok) return { error: "That email and password do not match.", values };

  await createSession({ userId: user.id, role: user.role as "STUDENT" | "EXPERT" | "ADMIN" });
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
