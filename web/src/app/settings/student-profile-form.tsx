"use client";

import { startTransition, useActionState } from "react";
import { saveStudentProfile } from "@/app/actions/account";
import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { FIELDS } from "@/lib/domain";

type Profile = { name: string; email: string; college: string; gradYear: string; field: string };

export function StudentProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(saveStudentProfile, undefined);
  return (
    <form
      // Submit by hand: a form `action` resets every field afterwards, which would wipe the edits when saving fails.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="card stack max-w-2xl"
    >
      <FormField label="Your name" name="name" defaultValue={profile.name} required maxLength={80} autoComplete="name" />
      <FormField label="Email" name="email-readonly" defaultValue={profile.email} disabled hint="Contact support to change the email you log in with." />
      <FormField label="College" name="college" defaultValue={profile.college} maxLength={120} autoComplete="organization" />
      <FormField label="Graduation year" name="gradYear" type="number" inputMode="numeric" min={2020} max={2035} defaultValue={profile.gradYear} />
      <div className="field">
        <label htmlFor="s-field">Field you are aiming for</label>
        <select id="s-field" name="field" className="input" defaultValue={profile.field} required>
          <option value="" disabled>Pick one</option>
          {FIELDS.map((f) => <option key={f.slug} value={f.slug}>{f.label}</option>)}
        </select>
        <p className="hint">Resume scans check for this field&rsquo;s keywords by default.</p>
      </div>
      {state?.error && <p role="alert" className="error-text">{state.error}</p>}
      {state?.ok && <p role="status" className="alert alert-ok">{state.ok}</p>}
      <SubmitButton pending={pending} className="btn btn-sm w-fit" pendingLabel="Saving…">Save profile</SubmitButton>
    </form>
  );
}
