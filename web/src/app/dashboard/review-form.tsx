"use client";

import { startTransition, useActionState } from "react";
import { reviewBooking } from "@/app/actions/booking";
import { SubmitButton } from "@/components/submit-button";

export function ReviewForm({ bookingId, expertName, when }: { bookingId: string; expertName: string; when: string }) {
  const [state, action, pending] = useActionState(reviewBooking, undefined);
  return (
    <form
      // Submit by hand: a form `action` resets every field afterwards, which would wipe the edits when saving fails.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="well grid gap-(--space-sm)"
    >
      <input type="hidden" name="id" value={bookingId} />
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-(--space-xs) font-semibold">Rate your session with {expertName} on {when}</legend>
        <div className="flex flex-wrap gap-(--space-xs)">
          {[5, 4, 3, 2, 1].map((n) => (
            <label key={n} className="chip relative">
              <input type="radio" name="rating" value={n} required defaultChecked={n === 5} />
              {n} {n === 1 ? "star" : "stars"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor={`c-${bookingId}`}>What helped, and what could be better?</label>
        <textarea id={`c-${bookingId}`} name="comment" className="input" rows={3} required minLength={10} maxLength={600} />
      </div>
      {state?.error && <p role="alert" className="error-text">{state.error}</p>}
      <SubmitButton pending={pending} className="btn btn-sm w-fit" pendingLabel="Posting…">Post review</SubmitButton>
    </form>
  );
}
