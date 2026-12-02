import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireUser } from "@/lib/auth";
import { expireUnansweredRequests } from "@/lib/slots";
import { StudentDashboard } from "./student-dashboard";
import { ExpertDashboard } from "./expert-dashboard";
import { AdminDashboard } from "./admin-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <div className="page py-(--space-2xl)">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  await connection();
  const user = await requireUser(undefined, "/dashboard");
  const sp = await searchParams;
  await expireUnansweredRequests();
  if (user.role === "ADMIN") return <AdminDashboard />;
  if (user.role === "EXPERT") return <ExpertDashboard user={user} />;
  return <StudentDashboard user={user} justBooked={sp.booked === "1"} />;
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-(--space-lg)" aria-busy="true" aria-label="Loading your dashboard">
      <div className="skeleton h-10 w-1/3" />
      <div className="grid gap-(--gap-columns) md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="card h-40" />)}
      </div>
    </div>
  );
}
