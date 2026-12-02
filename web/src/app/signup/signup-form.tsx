"use client";

import { useActionState } from "react";
import { signupStudent } from "@/app/actions/auth";
import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { FIELDS } from "@/lib/domain";

export function SignupForm({ next }: { next: string }) {
  const [state, action] = useActionState(signupStudent, undefined);
  const v = state?.values ?? {};
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="stack" noValidate>
      <input type="hidden" name="next" value={next} />
      {state?.error && <p role="alert" className="alert">{state.error}</p>}
      <FormField label="Full name" name="name" autoComplete="name" required defaultValue={v.name} errors={fe.name} />
      <FormField label="Email" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={v.email} errors={fe.email} />
      <FormField label="Password" name="password" type="password" autoComplete="new-password" required errors={fe.password} hint="At least 8 characters, with a letter and a number." />
      <div className="grid gap-(--space-md) sm:grid-cols-[minmax(0,1fr)_8rem]">
        <FormField label="College" name="college" autoComplete="organization" defaultValue={v.college} errors={fe.college} hint="Optional" />
        <FormField label="Graduating" name="gradYear" type="number" inputMode="numeric" min={2020} max={2035} placeholder="2027" defaultValue={v.gradYear} errors={fe.gradYear} />
      </div>
      <div className="field">
        <label htmlFor="f-field">Field you are aiming for</label>
        <select id="f-field" name="field" className="input" required defaultValue={v.field ?? ""} aria-invalid={fe.field ? true : undefined} aria-describedby={fe.field ? "f-field-err" : undefined}>
          <option value="" disabled>Choose a field</option>
          {FIELDS.map((f) => (
            <option key={f.slug} value={f.slug}>{f.label}</option>
          ))}
        </select>
        <p id="f-field-err" className="error-text">{fe.field?.[0]}</p>
      </div>
      <SubmitButton pendingLabel="Creating your account…">Create free account</SubmitButton>
    </form>
  );
}
