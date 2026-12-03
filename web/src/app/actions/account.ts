"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { FIELD_SLUGS } from "@/lib/domain";

export type AccountState = { error?: string; ok?: string } | undefined;

const studentProfileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  college: z.string().trim().max(120),
  gradYear: z.union([z.literal(""), z.coerce.number().int().min(2020, "Pick a year from 2020.").max(2035, "Pick a year up to 2035.")]),
  field: z.enum(FIELD_SLUGS, { message: "Pick the field you are aiming for." }),
});

export async function saveStudentProfile(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser(["STUDENT"]);
  const parsed = studentProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data;
  await db.user.update({
    where: { id: user.id },
    data: { name: d.name, college: d.college || null, gradYear: d.gradYear === "" ? null : d.gradYear, field: d.field },
  });
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}
