import { NextResponse, type NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { isAdminEmail, SESSION_COOKIE, SESSION_MAX_AGE_MS } from "@/lib/session";

const RECENT_SIGN_IN_SECONDS = 5 * 60;

function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return !!origin && origin === request.nextUrl.origin;
}

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
};

/** Exchanges a fresh Firebase ID token for a session cookie, if the email is on the `admins` list. */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Bad origin." }, { status: 403 });
  let idToken: unknown;
  try {
    ({ idToken } = (await request.json()) as { idToken?: unknown });
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  if (typeof idToken !== "string" || !idToken) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  try {
    const decoded = await adminAuth().verifyIdToken(idToken, true);
    if (Date.now() / 1000 - decoded.auth_time > RECENT_SIGN_IN_SECONDS) {
      return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    }
    if (!decoded.email || !(await isAdminEmail(decoded.email))) {
      return NextResponse.json({ error: "not_admin" }, { status: 403 });
    }
    const session = await adminAuth().createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_MS });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, session, { ...cookieOptions, maxAge: SESSION_MAX_AGE_MS / 1000 });
    return response;
  } catch (error) {
    console.error("[session] sign-in failed", error);
    return NextResponse.json({ error: "Sign-in could not be verified." }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Bad origin." }, { status: 403 });
  const value = request.cookies.get(SESSION_COOKIE)?.value;
  if (value) {
    try {
      const decoded = await adminAuth().verifySessionCookie(value);
      await adminAuth().revokeRefreshTokens(decoded.sub);
    } catch {
      // Cookie already invalid; just clear it.
    }
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return response;
}
