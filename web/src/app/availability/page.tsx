import type { Metadata } from "next";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { tzShort } from "@/lib/format";
import { AppPage } from "@/components/app-page";
import { AvailabilityForm } from "@/app/dashboard/availability-form";

export const metadata: Metadata = { title: "Availability" };

export default function AvailabilityPage() {
  return (
    <AppPage title="Availability" lead="Open the days and hours you can take sessions. Students only see slots inside these windows.">
      <Availability />
    </AppPage>
  );
}

async function Availability() {
  await connection();
  const user = await requireUser(["EXPERT"], "/availability");
  const profile = await db.expertProfile.findUnique({ where: { userId: user.id }, include: { availability: true } });
  if (!profile) return <p className="alert">Your expert profile is missing. Contact support.</p>;
  return (
    <div className="max-w-2xl">
      <AvailabilityForm windows={profile.availability} durationMin={profile.durationMin} tzLabel={tzShort(profile.timezone)} />
    </div>
  );
}
