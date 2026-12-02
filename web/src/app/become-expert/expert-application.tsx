"use client";

import { useActionState, useState } from "react";
import Stepper, { Step } from "@/components/reactbits/Stepper/Stepper";
import { signupExpert } from "@/app/actions/auth";
import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { FIELDS } from "@/lib/domain";

type Values = {
  name: string; email: string; password: string;
  title: string; company: string; yearsExp: string; linkedinUrl: string;
  fields: string[]; price: string; currency: string; durationMin: string; bio: string;
};

const EMPTY: Values = {
  name: "", email: "", password: "", title: "", company: "", yearsExp: "", linkedinUrl: "",
  fields: [], price: "", currency: "INR", durationMin: "45", bio: "",
};

// Which step owns each field, so a server error sends the expert back to the right step.
const STEP_OF: Record<string, number> = {
  name: 1, email: 1, password: 1, title: 2, company: 2, yearsExp: 2, linkedinUrl: 2,
  fields: 3, price: 3, currency: 3, durationMin: 3, bio: 3,
};

/** Tokens mapped onto the React Bits Stepper's own CSS variables. */
const STEPPER_THEME = {
  "--stepper-solid": "var(--color-ink)",
  "--stepper-solid-ink": "var(--color-on-ink)",
  "--stepper-ink": "var(--color-ink)",
  "--stepper-muted": "var(--color-muted)",
  "--stepper-track": "var(--color-rule)",
  "--stepper-frame": "var(--color-surface)",
  "--stepper-tile": "var(--color-surface)",
} as React.CSSProperties;

export function ExpertApplication() {
  const [state, action] = useActionState(signupExpert, undefined);
  const [values, setValues] = useState<Values>(EMPTY);
  const [step, setStep] = useState(1);
  const [localError, setLocalError] = useState("");
  const fe = state?.fieldErrors ?? {};

  // On a server error, jump to the first step with a problem (render-time adjustment, no effect needed).
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    const first = Object.keys(fe).map((k) => STEP_OF[k] ?? 3).sort()[0];
    if (first) setStep(first);
  }

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  const toggleField = (slug: string) =>
    setValues((v) => ({
      ...v,
      fields: v.fields.includes(slug) ? v.fields.filter((f) => f !== slug) : v.fields.length < 3 ? [...v.fields, slug] : v.fields,
    }));

  const required: Record<number, (keyof Values)[]> = { 1: ["name", "email", "password"], 2: ["title", "company", "yearsExp", "linkedinUrl"] };
  const next = () => {
    const missing = (required[step] ?? []).filter((k) => !String(values[k]).trim());
    if (missing.length) {
      setLocalError("Fill in every field on this step to continue.");
      return;
    }
    setLocalError("");
    setStep((s) => Math.min(3, s + 1));
  };

  return (
    <form action={action} className="card stack p-(--space-xl)" noValidate>
      {/* Steps unmount as they change, so the submitted values live here. */}
      {Object.entries(values).map(([k, v]) =>
        Array.isArray(v) ? v.map((f) => <input key={`${k}-${f}`} type="hidden" name={k} value={f} />) : <input key={k} type="hidden" name={k} value={v} />,
      )}
      <h2 className="text-(length:--text-xl)">Apply as an expert</h2>
      {state?.error && <p role="alert" className="alert">{state.error}</p>}
      <Stepper
        step={step}
        onStepChange={(s) => setStep(s)}
        showFooter={false}
        frame={false}
        theme="light"
        linear
        width="100%"
        transition="fade"
        style={STEPPER_THEME}
      >
        <Step title="Account">
          <div className="stack pt-(--space-md)">
            <FormField label="Full name" name="_name" autoComplete="name" value={values.name} onChange={set("name")} errors={fe.name} />
            <FormField label="Work email" name="_email" type="email" autoComplete="email" value={values.email} onChange={set("email")} errors={fe.email} />
            <FormField label="Password" name="_password" type="password" autoComplete="new-password" value={values.password} onChange={set("password")} errors={fe.password} hint="At least 8 characters, with a letter and a number." />
          </div>
        </Step>
        <Step title="Work">
          <div className="stack pt-(--space-md)">
            <FormField label="Current role" name="_title" placeholder="Senior software engineer" value={values.title} onChange={set("title")} errors={fe.title} />
            <FormField label="Where you work" name="_company" placeholder="Payments startup, Bengaluru" value={values.company} onChange={set("company")} errors={fe.company} hint="A description is fine if you would rather not name the company." />
            <FormField label="Years of experience" name="_yearsExp" type="number" inputMode="numeric" min={1} max={50} value={values.yearsExp} onChange={set("yearsExp")} errors={fe.yearsExp} />
            <FormField label="LinkedIn profile" name="_linkedinUrl" type="url" placeholder="https://www.linkedin.com/in/your-name" value={values.linkedinUrl} onChange={set("linkedinUrl")} errors={fe.linkedinUrl} />
          </div>
        </Step>
        <Step title="Sessions">
          <div className="stack pt-(--space-md)">
            <fieldset className="field m-0 border-0 p-0">
              <legend className="label mb-(--space-xs)">Fields you coach (up to three)</legend>
              <div className="flex flex-wrap gap-(--space-xs)">
                {FIELDS.map((f) => (
                  <label key={f.slug} className="chip relative">
                    <input type="checkbox" checked={values.fields.includes(f.slug)} onChange={() => toggleField(f.slug)} />
                    {f.label}
                  </label>
                ))}
              </div>
              <p className="error-text">{fe.fields?.[0]}</p>
            </fieldset>
            <div className="grid gap-(--space-md) sm:grid-cols-3">
              <div className="field">
                <label htmlFor="f-currency">Currency</label>
                <select id="f-currency" className="input" value={values.currency} onChange={set("currency")}>
                  <option value="INR">₹ INR</option>
                  <option value="USD">$ USD</option>
                </select>
              </div>
              <FormField label="Price per session" name="_price" type="number" inputMode="numeric" min={1} value={values.price} onChange={set("price")} errors={fe.price} />
              <div className="field">
                <label htmlFor="f-duration">Length</label>
                <select id="f-duration" className="input" value={values.durationMin} onChange={set("durationMin")}>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="f-bio">How you help students</label>
              <textarea id="f-bio" className="input" rows={4} maxLength={800} value={values.bio} onChange={set("bio")} aria-invalid={fe.bio ? true : undefined} aria-describedby="f-bio-hint" />
              <p id="f-bio-hint" className={fe.bio ? "error-text" : "hint"}>{fe.bio?.[0] ?? "What a session with you looks like, in two or three sentences."}</p>
            </div>
          </div>
        </Step>
      </Stepper>
      {localError && <p role="alert" className="error-text">{localError}</p>}
      <div className="flex justify-between gap-(--space-sm)">
        <button type="button" className="btn btn-quiet" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>
          Back
        </button>
        {step < 3 ? (
          <button type="button" className="btn btn-primary" onClick={next}>Continue</button>
        ) : (
          <SubmitButton pendingLabel="Sending your application…">Send application</SubmitButton>
        )}
      </div>
    </form>
  );
}
