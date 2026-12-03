import type { Metadata } from "next";
import { connection } from "next/server";
import { requireUser } from "@/lib/auth";
import { expireUnansweredRequests } from "@/lib/slots";
import { loadExpertBookings } from "@/lib/expert-data";
import { AppPage } from "@/components/app-page";
import { StudentSessions } from "./student-sessions";
import { ExpertSessions } from "./expert-sessions";

export const metadata: Metadata = { title: "Sessions" };

/** One address, two views: students see what they booked, experts see what they were booked for. */
export default function SessionsPage() {
  return (
    <AppPage title="Sessions">
      <Sessions />
    </AppPage>
  );
}

async function Sessions() {
  await connection();
  const user = await requireUser(["STUDENT", "EXPERT"], "/sessions");
  await expireUnansweredRequests();
  if (user.role === "STUDENT") return <StudentSessions user={user} />;
  const data = await loadExpertBookings(user.id);
  if (!data) return <p className="alert">Your expert profile is missing. Contact support.</p>;
  return <ExpertSessions data={data} />;
}
