# Swiki

Resume scores and paid mock interviews for final-year students. Students upload a resume and get a score with ranked fixes, then book a fixed-length session with an expert. Experts apply, get approved by an admin, set weekly hours and accept or decline requests.

Built with Next.js 16 (App Router, Cache Components), React 19, Prisma 7 on SQLite, Tailwind CSS 4 and React Bits components. The design system lives in `../design-system`.

## Setup

```bash
npm install
cp .env.example .env          # then set SESSION_SECRET to 32+ random characters
npx prisma migrate dev        # creates prisma/dev.db and the client
npx prisma db seed            # demo data
npm run dev                   # http://localhost:3000
```

`npx prisma db seed` wipes and refills the database. Anyone logged in before a reseed is sent back to the login page.

## Demo accounts

Every account uses the password `Swiki@2026`.

| Role    | Email                  | What to try                                                       |
| ------- | ---------------------- | ----------------------------------------------------------------- |
| Student | `student@example.com`  | Score a resume, book and pay for a session, review a past one     |
| Expert  | `expert@example.com`   | Accept or decline requests, mark sessions done, edit hours        |
| Admin   | `admin@example.com`    | Approve the pending expert application                            |

Other seeded experts sign in as `firstname.lastname@example.com`, for example `kavya.reddy@example.com`.

## How it works

- **Auth:** email and password, hashed with bcrypt (cost 12). A signed JWT session sits in an httpOnly cookie for 7 days. Every server action checks the role again; `src/proxy.ts` only redirects early. Login is rate limited and does not reveal which emails exist.
- **Resume scoring** (`src/lib/resume`): PDF or DOCX up to 5 MB, checked by its content rather than its extension. The score is impact 40%, structure 35% and keywords for the chosen field 25%. A resume with any high-priority fix left is capped at 74, so it never reads "Strong". Only the analysis is stored, never the file. Each student gets 5 free checks per 30 days.
- **Booking** (`src/lib/slots.ts`, `src/app/actions/booking.ts`): slots come from the expert's weekly hours in their own time zone. They open 12 hours ahead and run up to 14 days out. A new booking holds its slot for 15 minutes while awaiting payment. Clashes are checked again inside a transaction. The fee is 10%, rounded to whole rupees or dollars. Students can cancel up to 24 hours before a session.
- **Payments are test mode.** No card is charged. `payBooking` marks the booking paid with a `TEST-` reference. Connect Razorpay or Stripe there before going live, and turn declines into real refunds.
- **Video links:** accepting a booking creates a Jitsi Meet room link.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Before production

- Move from SQLite to Postgres (change the Prisma adapter and `DATABASE_URL`).
- Replace the in-memory rate limiter with a shared store such as Redis.
- Connect a real payment provider and its webhooks.
- Add email for booking requests, acceptances and reminders.
- Replace the booking photo (`public/images/booking-session.jpg`, CC BY-SA 4.0 from Wikimedia Commons, credited in the footer) with your own.
