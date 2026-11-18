import { NextResponse, type NextRequest } from "next/server";

// Cheap gate: bounce requests without a session cookie to /login.
// Full verification (signature, revocation, editor status) happens server-side in every page and action.
export function proxy(request: NextRequest) {
  // Store reviewers and members must be able to read the policy without signing in.
  if (request.nextUrl.pathname === "/privacy" || request.nextUrl.pathname === "/privacy/") {
    return NextResponse.next();
  }
  if (!request.cookies.get("__session")?.value) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|api/session|api/trivia|api/account|_next/static|_next/image|favicon.ico).*)"],
};
