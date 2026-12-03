import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { AppPage } from "@/components/app-page";
import { ProfileForm } from "@/app/dashboard/profile-form";
import { StudentProfileForm } from "./student-profile-form";

export const metadata: Metadata = { title: "Settings" };

/** Students edit who they are and what they aim for; experts edit their price and public profile. */
export default function SettingsPage() {
  return (
    <AppPage title="Settings">
      <Settings />
    </AppPage>
  );
}

async function Settings() {
  await connection();
  const user = await requireUser(["STUDENT", "EXPERT"], "/settings");

  if (user.role === "STUDENT") {
    return (
      <StudentProfileForm
        profile={{ name: user.name, email: user.email, college: user.college ?? "", gradYear: user.gradYear ? String(user.gradYear) : "", field: user.field ?? "" }}
      />
    );
  }

  const profile = await db.expertProfile.findUnique({ where: { userId: user.id } });
  if (!profile) return <p className="alert">Your expert profile is missing. Contact support.</p>;
  return (
    <div className="grid max-w-2xl gap-(--space-md)">
      {profile.status === "APPROVED" && (
        <p className="text-sm text-muted">
          Changes show on <Link href={`/experts/${profile.id}`} className="text-link">your public profile</Link> straight away. Sessions already booked keep the price they were booked at.
        </p>
      )}
      <ProfileForm
        profile={{
          title: profile.title, company: profile.company, bio: profile.bio, skills: profile.skills,
          fields: profile.fields.split(","), price: String(profile.price / 100), durationMin: String(profile.durationMin), currency: profile.currency,
        }}
      />
    </div>
  );
}
