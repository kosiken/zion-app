import { NextResponse, type NextRequest } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

// Account deletion for the mobile app (App Store 5.1.1(v), Google Play account-deletion policy).
// Auth is the Firebase ID token; deletes the user's trivia data, leaderboard entries and auth account.
export const dynamic = "force-dynamic";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: CORS });

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function DELETE(request: NextRequest) {
  const match = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "");
  if (!match) return json({ error: "unauthorized" }, 401);
  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(match[1]!, true)).uid;
  } catch {
    return json({ error: "unauthorized" }, 401);
  }

  try {
    const db = adminDb();
    const [cycles, results, attempts] = await Promise.all([
      db.collection("leaderboardCycles").select().get(),
      db.collection("userSetResults").where("uid", "==", uid).select().get(),
      db.collection("triviaAttempts").where("uid", "==", uid).select().get(),
    ]);
    const writer = db.bulkWriter();
    for (const cycle of cycles.docs) void writer.delete(cycle.ref.collection("entries").doc(uid));
    for (const doc of [...results.docs, ...attempts.docs]) void writer.delete(doc.ref);
    await writer.close();

    // Auth account last, so a failed data wipe can be retried with the same token.
    await adminAuth().deleteUser(uid);
    return json({ deleted: true });
  } catch (error) {
    console.error("account deletion failed", error);
    return json({ error: "server_error" }, 500);
  }
}
