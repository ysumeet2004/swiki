"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="stack" noValidate>
      <input type="hidden" name="next" value={next} />
      {state?.error && <p role="alert" className="alert">{state.error}</p>}
      <FormField label="Email" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={state?.values?.email} errors={state?.fieldErrors?.email} />
      <FormField label="Password" name="password" type="password" autoComplete="current-password" required errors={state?.fieldErrors?.password} />
      <SubmitButton pendingLabel="Logging in…">Log in</SubmitButton>
    </form>
  );
}
