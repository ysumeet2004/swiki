import { BOOKING_STATUS, type BookingStatus } from "@/lib/domain";
import { formatDateTime, formatMoney, tzShort } from "@/lib/format";
import type { ExpertBooking, ExpertBookings } from "@/lib/expert-data";
import { acceptBooking, completeBooking } from "@/app/actions/expert";
import { SubmitButton } from "@/components/submit-button";
import { DeclineForm } from "@/app/dashboard/decline-form";

export function RequestList({ requests, tz }: { requests: ExpertBooking[]; tz: string }) {
  return (
    <section className="card stack" aria-labelledby="req-head">
      <h2 id="req-head" className="text-(length:--text-xl)">Session requests</h2>
      {requests.length === 0 ? (
        <p className="text-sm text-muted">No requests waiting. New bookings show up here for you to accept.</p>
      ) : (
        <ul className="grid">
          {requests.map((b) => (
            <li key={b.id} className="grid gap-(--space-sm) border-t border-dashed border-rule py-(--space-md) first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
              <div>
                <p className="font-semibold">{b.student.name}: {b.topic}</p>
                <p className="text-sm text-muted">
                  <span className="num">{formatDateTime(b.startsAt, tz)} {tzShort(tz)}</span>, {b.durationMin} minutes{b.student.college ? `, ${b.student.college}` : ""}
                </p>
                {b.notes && <p className="mt-(--space-2xs) text-sm">Note: {b.notes}</p>}
              </div>
              <div className="flex flex-wrap items-start gap-(--space-xs)">
                <form action={acceptBooking}>
                  <input type="hidden" name="id" value={b.id} />
                  <SubmitButton className="btn btn-primary btn-sm" pendingLabel="Accepting…">Accept</SubmitButton>
                </form>
                <DeclineForm bookingId={b.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ToCloseList({ toClose, tz }: { toClose: ExpertBooking[]; tz: string }) {
  if (toClose.length === 0) return null;
  return (
    <section className="card card-alt stack" aria-labelledby="close-head">
      <h2 id="close-head" className="text-(length:--text-xl)">Mark finished sessions as done</h2>
      <p className="text-sm text-muted">A session counts towards your earnings once it is marked as done.</p>
      <ul className="grid gap-(--space-sm)">
        {toClose.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-(--space-sm)">
            <p>{b.student.name}, <span className="num">{formatDateTime(b.startsAt, tz)}</span></p>
            <form action={completeBooking}>
              <input type="hidden" name="id" value={b.id} />
              <SubmitButton className="btn btn-sm" pendingLabel="Saving…">Mark as done</SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ExpertSessions({ data }: { data: ExpertBookings }) {
  const { profile, requests, upcoming, toClose, history } = data;
  const tz = profile.timezone;
  return (
    <div className="grid gap-(--space-xl)">
      <RequestList requests={requests} tz={tz} />
      <ToCloseList toClose={toClose} tz={tz} />

      <section className="card stack" aria-labelledby="up-head">
        <h2 id="up-head" className="text-(length:--text-xl)">Confirmed sessions</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted">Sessions you accept appear here with their video link.</p>
        ) : (
          <ul className="grid gap-(--space-sm)">
            {upcoming.map((b) => (
              <li key={b.id} className="well flex flex-wrap items-center justify-between gap-(--space-sm)">
                <div>
                  <p className="font-semibold">{b.student.name}</p>
                  <p className="text-sm text-muted"><span className="num">{formatDateTime(b.startsAt, tz)} {tzShort(tz)}</span>, {b.topic}</p>
                </div>
                {b.meetingUrl && <a href={b.meetingUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Video link</a>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack" aria-labelledby="hist-head">
        <h2 id="hist-head" className="text-(length:--text-xl)">History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted">Finished, declined and cancelled sessions will be listed here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table min-w-[36rem]">
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">When ({tzShort(tz)})</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">You earn</th>
                  <th scope="col" className="text-right">Rating</th>
                </tr>
              </thead>
              <tbody>
                {history.map((b) => (
                  <tr key={b.id}>
                    <td>{b.student.name}<div className="text-xs text-muted">{b.topic}</div></td>
                    <td className="num">{formatDateTime(b.startsAt, tz)}</td>
                    <td><span className={`badge badge-${b.status}`}>{BOOKING_STATUS[b.status as BookingStatus]}</span></td>
                    <td className="num text-right">{b.status === "COMPLETED" ? formatMoney(b.price, b.currency) : "None"}</td>
                    <td className="num text-right">{b.review ? `${b.review.rating} of 5` : "None"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
