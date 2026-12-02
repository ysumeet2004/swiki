import { NextResponse, type NextRequest } from "next/server";

// Clears a session cookie that points at a user who no longer exists, then sends them to log in.
export function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/login", req.nextUrl));
  res.cookies.delete("swiki_session");
  return res;
}
