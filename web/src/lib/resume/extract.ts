import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";

export type ExtractResult = { ok: true; text: string } | { ok: false; error: string };

function isPdf(buf: Uint8Array) {
  return buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46; // %PDF
}
function isZip(buf: Uint8Array) {
  return buf[0] === 0x50 && buf[1] === 0x4b; // PK (docx is a zip)
}

/** Reads text from a PDF or DOCX by its bytes, not its claimed type. */
export async function extractResumeText(file: File): Promise<ExtractResult> {
  const buf = new Uint8Array(await file.arrayBuffer());
  try {
    if (isPdf(buf)) {
      const pdf = await getDocumentProxy(buf);
      const { text } = await extractText(pdf, { mergePages: false });
      const joined = (Array.isArray(text) ? text : [text]).join("\n");
      if (joined.trim().length < 50) {
        return { ok: false, error: "We could not read any text in this PDF. It may be a scanned image. Export it from Word or Google Docs as a PDF and try again." };
      }
      return { ok: true, text: joined };
    }
    if (isZip(buf) && file.name.toLowerCase().endsWith(".docx")) {
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
      if (value.trim().length < 50) return { ok: false, error: "This document looks empty. Check the file and try again." };
      return { ok: true, text: value };
    }
    return { ok: false, error: "Upload a PDF or a Word (.docx) file." };
  } catch {
    return { ok: false, error: "We could not open this file. It may be damaged or password protected." };
  }
}
