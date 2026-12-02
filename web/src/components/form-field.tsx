import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
};

export function FormField({ label, name, errors, hint, id, ...input }: Props) {
  const fieldId = id ?? `f-${name}`;
  const describedBy = errors?.length ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <input id={fieldId} name={name} className="input" aria-invalid={errors?.length ? true : undefined} aria-describedby={describedBy} {...input} />
      {errors?.length ? (
        <p id={`${fieldId}-err`} className="error-text">{errors[0]}</p>
      ) : (
        <p id={`${fieldId}-hint`} className="hint">{hint}</p>
      )}
    </div>
  );
}
