import { db } from "@/lib/db";
import { fieldLabel } from "@/lib/domain";
import { formatDate, formatMoney } from "@/lib/format";
import { reviewExpertApplication } from "@/app/actions/expert";
import { SubmitButton } from "@/components/submit-button";

export async function AdminDashboard() {
  const [pending, counts] = await Promise.all([
    db.expertProfile.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { user: { select: { name: true, email: true } } } }),
    Promise.all([
      db.user.count({ where: { role: "STUDENT" } }),
      db.expertProfile.count({ where: { status: "APPROVED" } }),
      db.booking.count({ where: { status: { in: ["PENDING", "CONFIRMED"] } } }),
      db.resume.count({ where: { deletedAt: null } }),
    ]),
  ]);
  const [students, experts, open, reports] = counts;

  return (
    <div className="grid gap-(--space-xl)">
      <h1 className="text-(length:--text-display-s)">Admin</h1>
      <dl className="grid grid-cols-2 gap-(--space-md) md:grid-cols-4">
        {[["Students", students], ["Live experts", experts], ["Open bookings", open], ["Resume reports", reports]].map(([label, n]) => (
          <div key={label} className="border-l-(length:--border-width) border-ink pl-(--space-md)">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="m-0 figure-num">{n}</dd>
          </div>
        ))}
      </dl>

      <section className="card stack" aria-labelledby="apps-head">
        <h2 id="apps-head" className="text-(length:--text-xl)">Expert applications</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-muted">No applications waiting.</p>
        ) : (
          <ul className="grid">
            {pending.map((e) => (
              <li key={e.id} className="grid gap-(--space-sm) border-t border-dashed border-rule py-(--space-md) first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,1fr)_auto]">
                <div className="grid gap-(--space-2xs)">
                  <p className="font-semibold">{e.user.name} <span className="font-normal text-muted">({e.user.email})</span></p>
                  <p className="text-sm">{e.title}, {e.company}, {e.yearsExp} years</p>
                  <p className="text-sm text-muted">
                    {e.fields.split(",").map(fieldLabel).join(", ")}. {formatMoney(e.price, e.currency)} for {e.durationMin} minutes. Applied {formatDate(e.createdAt, "Asia/Kolkata")}.
                  </p>
                  <p className="text-sm">{e.bio}</p>
                  {e.linkedinUrl && <a href={e.linkedinUrl} target="_blank" rel="noopener noreferrer" className="w-fit text-sm text-link">Check LinkedIn</a>}
                </div>
                <form action={reviewExpertApplication} className="flex items-start gap-(--space-xs)">
                  <input type="hidden" name="id" value={e.id} />
                  <SubmitButton className="btn btn-primary btn-sm" name="decision" value="approve" pendingLabel="Saving…">Approve</SubmitButton>
                  <SubmitButton className="btn btn-sm" name="decision" value="reject" pendingLabel="Saving…">Reject</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
