"use client";

import { useState } from "react";
import { declineBooking } from "@/app/actions/expert";
import { SubmitButton } from "@/components/submit-button";

/** Decline asks for an optional reason before it commits, so a misclick never drops a paid request. */
export function DeclineForm({ bookingId }: { bookingId: string }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>
        Decline
      </button>
    );
  }
  return (
    <form action={declineBooking} className="grid w-full gap-(--space-xs) md:w-72">
      <input type="hidden" name="id" value={bookingId} />
      <label htmlFor={`r-${bookingId}`} className="label">Reason for the student (optional)</label>
      <input id={`r-${bookingId}`} name="reason" className="input" maxLength={300} placeholder="That time no longer works for me" autoFocus />
      <div className="flex gap-(--space-xs)">
        <SubmitButton className="btn btn-danger btn-sm" pendingLabel="Declining…">Decline and refund</SubmitButton>
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOpen(false)}>Keep it</button>
      </div>
    </form>
  );
}
