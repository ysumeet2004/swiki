"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { FIELD_SLUGS, FREE_ANALYSES_PER_30_DAYS, MAX_RESUME_BYTES } from "@/lib/domain";
import { extractResumeText } from "@/lib/resume/extract";
import { analyzeResume } from "@/lib/resume/analyze";

export type UploadState = { error?: string } | undefined;

export async function analyzeUpload(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const user = await requireUser(["STUDENT"], "/resume");

  const field = z.enum(FIELD_SLUGS).safeParse(formData.get("field"));
  if (!field.success) return { error: "Pick the field you are applying for." };

  const file = formData.get("resume");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PDF or Word file to upload." };
  if (file.size > MAX_RESUME_BYTES) return { error: "This file is larger than 5 MB. Export a smaller PDF and try again." };
  if (!/\.(pdf|docx)$/i.test(file.name)) return { error: "Upload a PDF or a Word (.docx) file." };

  const since = new Date(Date.now() - 30 * 86400000);
  // Deleted reports still count: they are soft-deleted for exactly this reason.
  const used = await db.resume.count({ where: { userId: user.id, createdAt: { gte: since } } });
  if (used >= FREE_ANALYSES_PER_30_DAYS) {
    return { error: `You have used all ${FREE_ANALYSES_PER_30_DAYS} free checks for the last 30 days. Your next one frees up as the oldest check turns 30 days old.` };
  }

  const extracted = await extractResumeText(file);
  if (!extracted.ok) return { error: extracted.error };

  const a = analyzeResume(extracted.text, field.data);
  // Only the analysis is stored, never the file or its full text.
  const saved = await db.resume.create({
    data: {
      userId: user.id,
      fileName: file.name.slice(0, 120),
      targetField: field.data,
      wordCount: a.wordCount,
      score: a.score,
      impact: a.impact,
      structure: a.structure,
      keywords: a.keywords,
      fixes: JSON.stringify(a.fixes),
      found: JSON.stringify(a.found),
      missing: JSON.stringify(a.missing),
    },
  });
  redirect(`/resume/${saved.id}`);
}

export async function deleteResume(formData: FormData) {
  const user = await requireUser(["STUDENT"]);
  const id = String(formData.get("id") ?? "");
  // Wipe what the report said but keep the row, so deleting does not hand back a free check.
  await db.resume.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: { deletedAt: new Date(), fileName: "Deleted report", fixes: "[]", found: "[]", missing: "[]", wordCount: 0, score: 0, impact: 0, structure: 0, keywords: 0 },
  });
  redirect("/resumes");
}
