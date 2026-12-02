"use client";

import { startTransition, useActionState } from "react";
import { saveAvailability } from "@/app/actions/expert";
import { SubmitButton } from "@/components/submit-button";
import { minutesToHHMM } from "@/lib/time";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function AvailabilityForm({ windows, durationMin, tzLabel }: { windows: { weekday: number; startMin: number; endMin: number }[]; durationMin: number; tzLabel: string }) {
  const [state, action, pending] = useActionState(saveAvailability, undefined);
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
      <h2 className="text-(length:--text-xl)">Weekly hours <span className="text-sm font-normal text-muted">({tzLabel})</span></h2>
      <p className="text-sm text-muted">Students can book {durationMin} minute slots inside these hours, from 12 hours ahead up to two weeks out.</p>
      <table className="table">
        <thead><tr><th scope="col">Day</th><th scope="col">From</th><th scope="col">To</th></tr></thead>
        <tbody>
          {ORDER.map((d) => {
            const w = windows.find((x) => x.weekday === d);
            return (
              <tr key={d}>
                <td>
                  <label className="flex items-center gap-(--space-xs)">
                    <input type="checkbox" name={`on-${d}`} defaultChecked={!!w} className="size-5 accent-ink" />
                    {DAYS[d]}
                  </label>
                </td>
                <td>
                  <label className="visually-hidden" htmlFor={`s-${d}`}>{DAYS[d]} start</label>
                  <input id={`s-${d}`} name={`start-${d}`} type="time" step={900} defaultValue={minutesToHHMM(w?.startMin ?? 18 * 60)} className="input min-h-10 px-(--space-xs)" />
                </td>
                <td>
                  <label className="visually-hidden" htmlFor={`e-${d}`}>{DAYS[d]} end</label>
                  <input id={`e-${d}`} name={`end-${d}`} type="time" step={900} defaultValue={minutesToHHMM(w?.endMin ?? 21 * 60)} className="input min-h-10 px-(--space-xs)" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {state?.error && <p role="alert" className="error-text">{state.error}</p>}
      {state?.ok && <p role="status" className="alert alert-ok">{state.ok}</p>}
      <SubmitButton pending={pending} className="btn btn-sm w-fit" pendingLabel="Saving…">Save hours</SubmitButton>
    </form>
  );
}
