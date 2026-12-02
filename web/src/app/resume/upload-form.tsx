"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { FileUploadIcon } from "@hugeicons/core-free-icons";
import { analyzeUpload } from "@/app/actions/resume";
import { FIELDS, MAX_RESUME_BYTES } from "@/lib/domain";
import { Icon } from "@/components/icon";
import { SubmitButton } from "@/components/submit-button";
import ClickSpark from "@/components/reactbits/ClickSpark/ClickSpark";

export function UploadForm({ defaultField, left }: { defaultField: string; left: number }) {
  const [state, action, pending] = useActionState(analyzeUpload, undefined);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [clientError, setClientError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  // Canvas cannot read CSS variables, so resolve the ink token on the client (the canvas only draws after mount).
  const [sparkColor] = useState(() =>
    typeof window === "undefined" ? undefined : getComputedStyle(document.documentElement).getPropertyValue("--color-ink").trim() || undefined,
  );

  const accept = (f: File | undefined | null) => {
    if (!f) return;
    if (!/\.(pdf|docx)$/i.test(f.name)) return setClientError("Upload a PDF or a Word (.docx) file."), setFile(null);
    if (f.size > MAX_RESUME_BYTES) return setClientError("This file is larger than 5 MB."), setFile(null);
    setClientError("");
    setFile(f);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f && input.current) {
      const dt = new DataTransfer();
      dt.items.add(f);
      input.current.files = dt.files;
    }
    accept(f);
  };

  const error = clientError || state?.error;

  return (
    <form
      // Submit by hand: a form `action` resets the inputs afterwards, which would drop the chosen file on an error.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="card stack p-(--space-xl)"
    >
      <label
        htmlFor="resume-file"
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`grid cursor-pointer place-items-center gap-(--space-xs) rounded-(--radius-card) border-2 border-dashed border-ink px-(--space-lg) py-(--space-2xl) text-center transition-colors duration-(--dur-micro) ${dragging ? "bg-accent" : "bg-paper hover:bg-paper-2"} has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-focus`}
      >
        <Icon icon={FileUploadIcon} size={32} />
        <span className="font-display text-xl font-bold">{file ? file.name : "Drop your resume here"}</span>
        <span className="text-sm text-muted">{file ? `${(file.size / 1024).toFixed(0)} KB, ready to score` : "or choose a file. PDF or Word, up to 5 MB"}</span>
        <input
          ref={input}
          id="resume-file"
          name="resume"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="visually-hidden"
          aria-describedby="upload-help"
          onChange={(e) => accept(e.target.files?.[0])}
        />
      </label>

      <div className="field">
        <label htmlFor="field">Field you are applying for</label>
        <select id="field" name="field" className="input" defaultValue={defaultField || FIELDS[0].slug}>
          {FIELDS.map((f) => <option key={f.slug} value={f.slug}>{f.label}</option>)}
        </select>
        <p className="hint">Keywords are checked against this field.</p>
      </div>

      {error && <p role="alert" className="alert">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-(--space-sm)">
        <p id="upload-help" className="text-sm text-muted">
          {left > 0 ? `${left} of 5 free checks left this month. We keep the scores, never the file.` : "You have used this month's free checks."}
        </p>
        <ClickSpark sparkColor={sparkColor} sparkCount={10} sparkRadius={22} disabled={!file || left === 0}>
          {left > 0 ? (
            file ? (
              <SubmitButton pending={pending} pendingLabel="Reading your resume…">Score my resume</SubmitButton>
            ) : (
              <button type="button" className="btn btn-primary" disabled>Choose a file first</button>
            )
          ) : (
            <button type="button" className="btn btn-primary" disabled>No checks left</button>
          )}
        </ClickSpark>
      </div>
    </form>
  );
}
