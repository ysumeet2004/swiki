import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Optimistic check only: pages and actions re-verify the user against the database.
const PROTECTED = [
  "/dashboard", "/resume/", "/bookings", "/sessions", "/settings",
  // Student pages
  "/resumes", "/payments",
  // Expert pages
  "/availability", "/earnings", "/reviews",
];
// Signed-in users already have a role and a workspace: the landing page, sign-up and the expert
// application are for visitors, and showing them to a student or an expert mixes the two sides.
const VISITOR_ONLY = ["/login", "/signup", "/become-expert"];

async function hasValidSession(token: string | undefined) {
  const secret = process.env.SESSION_SECRET;
  if (!token || !secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const signedIn = await hasValidSession(req.cookies.get("swiki_session")?.value);

  if (PROTECTED.some((p) => (p.endsWith("/") ? path.startsWith(p) : path === p || path.startsWith(`${p}/`))) && !signedIn) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  if (signedIn && (path === "/" || VISITOR_ONLY.some((p) => path === p || path.startsWith(`${p}/`)))) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp)$).*)"],
};
