import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readSession, type Role } from "./session";

/** The signed-in user, re-read from the database so a deleted user or changed role takes effect at once. */
export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, timezone: true, college: true, gradYear: true, field: true },
  });
  return user ? { ...user, role: user.role as Role } : null;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(roles?: Role[], next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    // A signed cookie for a missing user would bounce between /login and /dashboard; clear it first.
    if (await readSession()) redirect("/auth/clear");
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }
  if (roles && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}
