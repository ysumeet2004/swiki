"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { createBooking } from "@/app/actions/booking";
import { Icon } from "@/components/icon";
import { SubmitButton } from "@/components/submit-button";

type Day = { key: string; label: string; slots: { iso: string; label: string }[] };

export function BookingPanel(props: {
  expertId: string; expertName: string; price: string; fee: string; total: string; tzLabel: string; days: Day[]; signedIn: boolean;
}) {
  const [state, action] = useActionState(createBooking, undefined);
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState<string>("");
  const day = props.days[dayIdx];

  if (props.days.length === 0) {
    return (
      <div className="card card-alt stack">
        <h2 className="text-(length:--text-xl)">No open times right now</h2>
        <p className="text-sm text-muted">{props.expertName} has no free slots in the next two weeks. Try another expert in the same field.</p>
        <Link href="/experts" className="btn w-fit">See other experts</Link>
      </div>
    );
  }

  return (
    <form action={action} className="card card-alt stack">
      <input type="hidden" name="expertId" value={props.expertId} />
      <input type="hidden" name="startsAt" value={slot} />
      <h2 className="text-(length:--text-xl)">
        Book {props.expertName} <span className="text-sm font-normal text-muted">(times in {props.tzLabel})</span>
      </h2>

      <div className="-mx-(--space-lg) overflow-x-auto px-(--space-lg)">
        <div role="group" aria-label="Day" className="flex w-max gap-(--space-xs)">
          {props.days.map((d, i) => (
            <button key={d.key} type="button" className="chip" aria-pressed={i === dayIdx} onClick={() => { setDayIdx(i); setSlot(""); }}>
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label={`Times on ${day!.label}`} className="flex flex-wrap gap-(--space-xs)">
        {day!.slots.map((s) => (
          <button key={s.iso} type="button" className="chip num" aria-pressed={slot === s.iso} onClick={() => setSlot(s.iso)}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor="topic">What do you want to practise?</label>
        <input id="topic" name="topic" className="input" required maxLength={120} placeholder="Coding round, case interview, HR round" />
      </div>
      <div className="field">
        <label htmlFor="notes">Anything they should know first</label>
        <textarea id="notes" name="notes" className="input" rows={3} maxLength={600} placeholder="Optional: the company or role you are preparing for" />
      </div>

      <hr className="rule" />
      <dl className="grid grid-cols-[1fr_auto] gap-y-(--space-2xs) text-sm">
        <dt>Session</dt><dd className="m-0 text-right num">{props.price}</dd>
        <dt>Platform fee (10%)</dt><dd className="m-0 text-right num">{props.fee}</dd>
        <dt className="text-lg font-semibold">Total</dt><dd className="m-0 text-right text-lg font-semibold num">{props.total}</dd>
      </dl>

      {state?.error && <p role="alert" className="alert">{state.error}</p>}

      {props.signedIn ? (
        slot ? (
          <SubmitButton pendingLabel="Holding your slot…">
            Continue to payment
            <span className="btn-icon" aria-hidden="true"><Icon icon={ArrowRight01Icon} size={14} /></span>
          </SubmitButton>
        ) : (
          <button type="button" className="btn btn-primary" aria-disabled="true" disabled>Pick a time to continue</button>
        )
      ) : (
        <Link href={`/signup?next=/experts/${props.expertId}`} className="btn btn-primary">Sign up free to book</Link>
      )}
      <p className="text-xs text-muted">Your slot is held for 15 minutes while you pay. If {props.expertName} declines, you get a full refund.</p>
    </form>
  );
}
