import { NextResponse, type NextRequest } from "next/server";

// Public: sign-in, privacy policy, certificate /verify, the /app landing page and its assets, Bible files, and the mobile app's APIs.
const PUBLIC = /^\/(login|privacy|verify|app|app\.html|privacy\.html)\/?$|^\/(app-assets|bibles|api\/session|api\/trivia|api\/account)(\/|$)/;

// Cheap gate: bounce requests without a session cookie to /login.
// Full verification (signature, revocation, admin list) happens server-side in every page and action.
export function proxy(request: NextRequest) {
  if (PUBLIC.test(request.nextUrl.pathname)) return NextResponse.next();
  if (!request.cookies.get("__session")?.value) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
