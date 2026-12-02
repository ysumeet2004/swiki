// Demo data. Every person and review here is fictional sample data for development.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { analyzeResume } from "../src/lib/resume/analyze";
import { zonedParts, zonedToUtc } from "../src/lib/time";

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }) });
const PASSWORD = "Swiki@2026";
const IST = "Asia/Kolkata";

type ExpertSeed = {
  name: string; email: string; title: string; company: string; fields: string[]; skills: string;
  yearsExp: number; price: number; currency?: string; durationMin?: number; timezone?: string; bio: string;
  windows: [number, number, number][]; status?: string;
};

const EXPERTS: ExpertSeed[] = [
  { name: "Ananya Iyer", email: "expert@example.com", title: "Senior software engineer", company: "Payments startup, Bengaluru", fields: ["software"], skills: "DSA, system design, Java, Spring", yearsExp: 6, price: 1499, bio: "I sit on the campus hiring panel for new graduates and run the coding round. Expect a real DSA question, then honest notes on how you explained it.", windows: [[1, 18 * 60, 21 * 60], [3, 18 * 60, 21 * 60], [6, 10 * 60, 13 * 60]] },
  { name: "Rohan Mehta", email: "rohan.mehta@example.com", title: "Product manager", company: "Consumer app, Mumbai", fields: ["product"], skills: "Product sense, metrics, case rounds", yearsExp: 5, price: 1799, bio: "I moved from engineering to product through an APM programme. We practise product sense and metrics questions the way APM panels ask them.", windows: [[2, 19 * 60, 22 * 60], [4, 19 * 60, 22 * 60], [0, 11 * 60, 14 * 60]] },
  { name: "Kavya Reddy", email: "kavya.reddy@example.com", title: "Data scientist", company: "E-commerce marketplace, Hyderabad", fields: ["data"], skills: "SQL, Python, statistics, A/B tests", yearsExp: 4, price: 1299, bio: "SQL rounds, case-style analytics questions and ML basics. Bring a project from your resume and I will question it like an interviewer would.", windows: [[1, 20 * 60, 22 * 60], [5, 18 * 60, 21 * 60], [6, 15 * 60, 18 * 60]] },
  { name: "Arjun Nair", email: "arjun.nair@example.com", title: "Associate", company: "Strategy consulting firm, Gurugram", fields: ["consulting"], skills: "Case interviews, guesstimates, PEI", yearsExp: 3, price: 1999, durationMin: 60, bio: "I cleared consulting placements from campus. A full case with a guesstimate, then a structured debrief on your framework and maths.", windows: [[6, 10 * 60, 16 * 60], [0, 10 * 60, 14 * 60]] },
  { name: "Meera Kulkarni", email: "meera.kulkarni@example.com", title: "Equity research analyst", company: "Investment bank, Mumbai", fields: ["finance"], skills: "Valuation, accounting, DCF", yearsExp: 5, price: 1599, bio: "Technical finance rounds: accounting links between statements, valuation and a walk-through of a stock pitch.", windows: [[2, 20 * 60, 22 * 60], [4, 20 * 60, 22 * 60], [6, 11 * 60, 14 * 60]] },
  { name: "Siddharth Rao", email: "siddharth.rao@example.com", title: "Product designer", company: "SaaS company, Pune", fields: ["design"], skills: "Portfolio review, UX case, Figma", yearsExp: 6, price: 1399, bio: "I review junior design portfolios every hiring season. We walk through yours and practise the case presentation round.", windows: [[3, 19 * 60, 21 * 60], [0, 16 * 60, 19 * 60]] },
  { name: "Priya Sharma", email: "priya.sharma@example.com", title: "Brand manager", company: "FMCG company, Delhi", fields: ["marketing"], skills: "Brand cases, marketing GDs, summer projects", yearsExp: 4, price: 1199, bio: "Marketing interviews and group discussions for brand and sales roles. Bring your summer project and we will sharpen how you present it.", windows: [[1, 19 * 60, 21 * 60], [4, 19 * 60, 21 * 60]] },
  { name: "Vikram Singh", email: "vikram.singh@example.com", title: "Design engineer", company: "Automotive manufacturer, Chennai", fields: ["core"], skills: "Mechanical design, CAD, manufacturing", yearsExp: 7, price: 999, bio: "Core mechanical interviews: strength of materials, manufacturing processes and your final-year project, asked the way core companies ask them.", windows: [[6, 9 * 60, 12 * 60], [0, 9 * 60, 12 * 60]] },
  { name: "Neha Gupta", email: "neha.gupta@example.com", title: "HR business partner", company: "IT services company, Noida", fields: ["hr"], skills: "HR rounds, behavioural, salary talks", yearsExp: 8, price: 899, durationMin: 30, bio: "I have run hundreds of HR rounds. Short, focused practice on tell-me-about-yourself, strengths and how to talk about offers.", windows: [[2, 18 * 60, 20 * 60], [3, 18 * 60, 20 * 60], [5, 18 * 60, 20 * 60]] },
  { name: "Daniel Okafor", email: "daniel.okafor@example.com", title: "Staff engineer", company: "Cloud infrastructure company, London", fields: ["software"], skills: "System design, behavioural, global applications", yearsExp: 10, price: 60, currency: "USD", durationMin: 60, timezone: "Europe/London", bio: "For students applying abroad: system design basics and behavioural rounds in the format UK and US companies use.", windows: [[2, 17 * 60, 20 * 60], [6, 10 * 60, 13 * 60]] },
  { name: "Sofia Martinez", email: "sofia.martinez@example.com", title: "Analytics lead", company: "Retail chain, Toronto", fields: ["data", "product"], skills: "Analytics cases, SQL, stakeholder stories", yearsExp: 7, price: 45, currency: "USD", timezone: "America/Toronto", bio: "Analytics and product analytics interviews for North American roles, with practice on telling a clear story from data.", windows: [[1, 9 * 60, 11 * 60], [3, 9 * 60, 11 * 60]] },
  { name: "Ishaan Verma", email: "ishaan.verma@example.com", title: "Backend engineer", company: "Fintech startup, Bengaluru", fields: ["software"], skills: "Node, databases, API design", yearsExp: 2, price: 799, bio: "Recently on the other side of campus placements. Practical backend rounds and a resume walk-through.", windows: [[2, 20 * 60, 22 * 60]], status: "PENDING" },
];

const STUDENTS = [
  { name: "Aarav Patel", email: "student@example.com", college: "NIT Surat", gradYear: 2027, field: "software" },
  { name: "Diya Menon", email: "diya.menon@example.com", college: "Christ University, Bengaluru", gradYear: 2026, field: "marketing" },
  { name: "Kabir Joshi", email: "kabir.joshi@example.com", college: "IIT Roorkee", gradYear: 2026, field: "consulting" },
  { name: "Sneha Pillai", email: "sneha.pillai@example.com", college: "SRM Institute, Chennai", gradYear: 2027, field: "data" },
  { name: "Omar Sheikh", email: "omar.sheikh@example.com", college: "Jamia Millia Islamia", gradYear: 2026, field: "finance" },
  { name: "Tanvi Desai", email: "tanvi.desai@example.com", college: "MIT World Peace University, Pune", gradYear: 2027, field: "design" },
];

const REVIEWS = [
  "Clear feedback on exactly where my explanation lost the thread. The follow-up questions felt like the real round.",
  "Very practical. I left with three things to fix and a better way to open my answers.",
  "Asked tough questions about my project and then showed me how to answer them in a structured way.",
  "Friendly but honest. The mock felt close to my actual interview a week later.",
  "Good session. I wish it had been a little longer, but the notes afterwards were detailed.",
  "Helped me stop rambling in the case. The framework tips were simple and they worked.",
];

const SAMPLE_RESUME_1 = `Aarav Patel
aarav.patel@example.com | +91 98765 43210 | github.com/aarav-sample
Education
B.Tech Computer Engineering, NIT Surat, 2023 to 2027, CGPA 8.4
Projects
- Worked on a campus canteen ordering app using React and Node
- Responsible for the database design in MySQL
- Made a chat feature for the app
Skills
Java, Python, JavaScript, React, SQL, Git
Achievements
- Participated in Smart India Hackathon 2024`;

const SAMPLE_RESUME_2 = `Aarav Patel
aarav.patel@example.com | +91 98765 43210 | linkedin.com/in/aarav-sample | github.com/aarav-sample
Education
B.Tech Computer Engineering, NIT Surat, 2023 to 2027, CGPA 8.4
Experience
Software engineering intern, Logistics startup, Ahmedabad, May 2025 to July 2025
- Built a REST API in Node that tracks 1,200 daily deliveries, replacing a shared spreadsheet
- Reduced report generation time from 40 seconds to 6 seconds by adding SQL indexes
- Wrote 85 unit tests and set up Git hooks that block failing commits
Projects
- Built a canteen ordering app in React and Node used by 600 students in its first month
- Designed the MySQL schema and cut order lookup time by 70%
- Deployed the app on AWS with Docker and a simple CI pipeline
Skills
Java, Python, JavaScript, React, Node, SQL, Git, Docker, AWS, Linux, data structures, algorithms
Achievements
- Finalist, Smart India Hackathon 2024, team of 6 out of 300 teams
- Solved 450 problems on competitive programming sites`;

function nextWeekday(weekday: number, minuteOfDay: number, tz: string, weeksAhead = 0) {
  const now = new Date();
  for (let i = 1; i <= 8; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    const p = zonedParts(d, tz);
    if (p.weekday === weekday) {
      const base = zonedToUtc(p.y, p.m, p.d, minuteOfDay, tz);
      return new Date(base.getTime() + weeksAhead * 7 * 86400000);
    }
  }
  throw new Error("no weekday");
}

function daysAgo(days: number, minuteOfDay: number) {
  const p = zonedParts(new Date(Date.now() - days * 86400000), IST);
  return zonedToUtc(p.y, p.m, p.d, minuteOfDay, IST);
}

async function main() {
  console.log("Clearing old demo data");
  await db.review.deleteMany();
  await db.booking.deleteMany();
  await db.availability.deleteMany();
  await db.resume.deleteMany();
  await db.expertProfile.deleteMany();
  await db.user.deleteMany();

  const hash = await bcrypt.hash(PASSWORD, 12);

  await db.user.create({ data: { name: "Swiki Admin", email: "admin@example.com", passwordHash: hash, role: "ADMIN" } });

  const students = [];
  for (const s of STUDENTS) {
    students.push(await db.user.create({ data: { ...s, passwordHash: hash, role: "STUDENT" } }));
  }

  const experts = [];
  for (const e of EXPERTS) {
    const user = await db.user.create({
      data: {
        name: e.name,
        email: e.email,
        passwordHash: hash,
        role: "EXPERT",
        timezone: e.timezone ?? IST,
        expertProfile: {
          create: {
            title: e.title,
            company: e.company,
            bio: e.bio,
            fields: e.fields.join(","),
            skills: e.skills,
            yearsExp: e.yearsExp,
            price: e.price * 100,
            currency: e.currency ?? "INR",
            durationMin: e.durationMin ?? 45,
            timezone: e.timezone ?? IST,
            linkedinUrl: `https://www.linkedin.com/in/${e.email.split("@")[0]!.replace(".", "-")}-sample`,
            status: e.status ?? "APPROVED",
            availability: { create: e.windows.map(([weekday, startMin, endMin]) => ({ weekday, startMin, endMin })) },
          },
        },
      },
      include: { expertProfile: true },
    });
    experts.push(user.expertProfile!);
  }

  const [aarav, diya, kabir, sneha, omar, tanvi] = students as [typeof students[0], ...typeof students];
  const [ananya, rohan, kavya, arjun, meera, siddharth, priya, vikram, neha, daniel, sofia] = experts as [typeof experts[0], ...typeof experts];

  type B = { student: typeof aarav; expert: typeof ananya; startsAt: Date; status: string; topic: string; review?: [number, string]; declineReason?: string };
  const bookings: B[] = [
    // Past sessions with reviews, spread across experts so ratings are real aggregates of seeded reviews.
    { student: aarav, expert: ananya, startsAt: daysAgo(20, 19 * 60), status: "COMPLETED", topic: "DSA round: arrays and hashing", review: [5, REVIEWS[0]!] },
    { student: sneha, expert: ananya, startsAt: daysAgo(15, 18 * 60 + 45), status: "COMPLETED", topic: "Resume walk-through", review: [4, REVIEWS[1]!] },
    { student: kabir, expert: ananya, startsAt: daysAgo(9, 19 * 60 + 30), status: "COMPLETED", topic: "Coding round practice", review: [5, REVIEWS[3]!] },
    { student: kabir, expert: arjun, startsAt: daysAgo(18, 11 * 60), status: "COMPLETED", topic: "Profitability case", review: [5, REVIEWS[5]!] },
    { student: omar, expert: arjun, startsAt: daysAgo(6, 12 * 60), status: "COMPLETED", topic: "Market entry case", review: [4, REVIEWS[4]!] },
    { student: diya, expert: priya, startsAt: daysAgo(12, 19 * 60), status: "COMPLETED", topic: "Brand case and GD tips", review: [5, REVIEWS[1]!] },
    { student: sneha, expert: kavya, startsAt: daysAgo(10, 20 * 60), status: "COMPLETED", topic: "SQL round", review: [5, REVIEWS[2]!] },
    { student: omar, expert: meera, startsAt: daysAgo(8, 20 * 60), status: "COMPLETED", topic: "Accounting technicals", review: [4, REVIEWS[3]!] },
    { student: tanvi, expert: siddharth, startsAt: daysAgo(14, 19 * 60), status: "COMPLETED", topic: "Portfolio review", review: [5, REVIEWS[0]!] },
    { student: aarav, expert: rohan, startsAt: daysAgo(25, 19 * 60), status: "COMPLETED", topic: "Product sense basics", review: [4, REVIEWS[4]!] },
    { student: kabir, expert: daniel, startsAt: daysAgo(11, 17 * 60), status: "COMPLETED", topic: "Behavioural round for UK roles", review: [5, REVIEWS[2]!] },
    { student: tanvi, expert: neha, startsAt: daysAgo(5, 18 * 60), status: "COMPLETED", topic: "HR round", review: [4, REVIEWS[1]!] },
    { student: diya, expert: vikram, startsAt: daysAgo(30, 10 * 60), status: "COMPLETED", topic: "Core round practice", review: [4, REVIEWS[5]!] },
    { student: sneha, expert: sofia, startsAt: daysAgo(16, 9 * 60), status: "COMPLETED", topic: "Analytics case", review: [5, REVIEWS[3]!] },
    // The demo student's own history and upcoming sessions.
    { student: aarav, expert: kavya, startsAt: daysAgo(3, 20 * 60), status: "COMPLETED", topic: "SQL joins and window functions" },
    { student: aarav, expert: siddharth, startsAt: daysAgo(4, 19 * 60), status: "DECLINED", topic: "Portfolio feedback", declineReason: "I only review design portfolios. Try a software expert for this." },
    { student: aarav, expert: ananya, startsAt: nextWeekday(3, 18 * 60, IST), status: "CONFIRMED", topic: "System design for freshers" },
    { student: aarav, expert: rohan, startsAt: nextWeekday(4, 19 * 60, IST), status: "PENDING", topic: "APM case practice" },
    // The demo expert's queue.
    { student: sneha, expert: ananya, startsAt: nextWeekday(1, 18 * 60 + 45, IST), status: "PENDING", topic: "Graph problems" },
    { student: kabir, expert: ananya, startsAt: nextWeekday(6, 10 * 60 + 45, IST), status: "PENDING", topic: "Mock coding round" },
    { student: tanvi, expert: ananya, startsAt: nextWeekday(1, 19 * 60 + 30, IST, 1), status: "CONFIRMED", topic: "Frontend basics" },
    { student: omar, expert: ananya, startsAt: daysAgo(1, 18 * 60), status: "CONFIRMED", topic: "Resume walk-through" },
  ];

  for (const b of bookings) {
    const booking = await db.booking.create({
      data: {
        studentId: b.student.id,
        expertId: b.expert.id,
        startsAt: b.startsAt,
        durationMin: b.expert.durationMin,
        topic: b.topic,
        price: b.expert.price,
        platformFee: Math.round((b.expert.price * 0.1) / 100) * 100,
        currency: b.expert.currency,
        status: b.status,
        paymentRef: `TEST-SEED${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
        declineReason: b.declineReason ?? null,
        meetingUrl: b.status === "CONFIRMED" || b.status === "COMPLETED" ? `https://meet.jit.si/swiki-seed-${Math.random().toString(36).slice(2, 10)}` : null,
        createdAt: new Date(Math.min(Date.now(), b.startsAt.getTime()) - 3 * 86400000),
      },
    });
    if (b.review) await db.review.create({ data: { bookingId: booking.id, rating: b.review[0], comment: b.review[1] } });
  }

  for (const e of experts) {
    const agg = await db.review.aggregate({ where: { booking: { expertId: e.id } }, _avg: { rating: true }, _count: true });
    await db.expertProfile.update({ where: { id: e.id }, data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count } });
  }

  for (const [text, ago, name] of [[SAMPLE_RESUME_1, 12, "Aarav_Patel_resume_v1.pdf"], [SAMPLE_RESUME_2, 2, "Aarav_Patel_resume_v2.pdf"]] as const) {
    const a = analyzeResume(text, "software");
    await db.resume.create({
      data: {
        userId: aarav.id, fileName: name, targetField: "software", wordCount: a.wordCount, score: a.score, impact: a.impact,
        structure: a.structure, keywords: a.keywords, fixes: JSON.stringify(a.fixes), found: JSON.stringify(a.found),
        missing: JSON.stringify(a.missing), createdAt: new Date(Date.now() - ago * 86400000),
      },
    });
    console.log(`  ${name}: score ${a.score} (impact ${a.impact}, structure ${a.structure}, keywords ${a.keywords})`);
  }

  console.log(`Seeded ${students.length} students, ${experts.length} experts, ${bookings.length} bookings. Password for every demo account: ${PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
