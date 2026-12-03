"use client";

import { startTransition, useActionState, useState } from "react";
import { saveProfile } from "@/app/actions/expert";
import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { FIELDS, platformFee } from "@/lib/domain";

type Profile = { title: string; company: string; bio: string; skills: string; fields: string[]; price: string; durationMin: string; currency: string };

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(saveProfile, undefined);
  const [price, setPrice] = useState(profile.price);
  const [duration, setDuration] = useState(profile.durationMin);
  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: profile.currency, maximumFractionDigits: 0 }).format(n);
  const p = Number(price);
  const hourly = p > 0 && Number(duration) > 0 ? (p * 60) / Number(duration) : null;

  return (
    <form
      // Submit by hand: a form `action` resets every field afterwards, which would wipe the edits when saving fails.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="card stack"
    >
      <h2 className="text-(length:--text-xl)">Fee and session length</h2>
      <div className="grid gap-(--space-md) sm:grid-cols-2">
        <FormField
          label={`Price per session (${profile.currency})`}
          name="price"
          type="number"
          inputMode="numeric"
          min={1}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
        <div className="field">
          <label htmlFor="p-duration">Length</label>
          <select id="p-duration" name="durationMin" className="input" value={duration} onChange={(e) => setDuration(e.target.value)}>
            <option value="30">30 minutes</option>
            <option value="45">45 minutes</option>
            <option value="60">60 minutes</option>
          </select>
        </div>
      </div>
      {hourly !== null && (
        <p className="well text-sm" aria-live="polite">
          That is <strong className="num">{fmt(hourly)} per hour</strong>. Students pay <span className="num">{fmt(p + platformFee(p * 100) / 100)}</span> per session including the platform fee, and you keep <span className="num">{fmt(p)}</span>.
        </p>
      )}

      <h2 className="mt-(--space-md) text-(length:--text-xl)">Public profile</h2>
      <FormField label="Current role" name="title" defaultValue={profile.title} required />
      <FormField label="Where you work" name="company" defaultValue={profile.company} required />
      <fieldset className="field m-0 border-0 p-0">
        <legend className="label mb-(--space-xs)">Fields you coach (up to three)</legend>
        <div className="flex flex-wrap gap-(--space-xs)">
          {FIELDS.map((f) => (
            <label key={f.slug} className="chip relative">
              <input type="checkbox" name="fields" value={f.slug} defaultChecked={profile.fields.includes(f.slug)} />
              {f.label}
            </label>
          ))}
        </div>
      </fieldset>
      <FormField label="Skills you cover" name="skills" defaultValue={profile.skills} hint="Comma separated, for example: DSA, system design, HR round" />
      <div className="field">
        <label htmlFor="p-bio">How you help students</label>
        <textarea id="p-bio" name="bio" className="input" rows={4} maxLength={800} defaultValue={profile.bio} required />
      </div>
      {state?.error && <p role="alert" className="error-text">{state.error}</p>}
      {state?.ok && <p role="status" className="alert alert-ok">{state.ok}</p>}
      <SubmitButton pending={pending} className="btn btn-sm w-fit" pendingLabel="Saving…">Save</SubmitButton>
    </form>
  );
}
