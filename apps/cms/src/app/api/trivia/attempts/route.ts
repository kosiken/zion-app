import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ID_PATTERN } from "@/lib/content";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

// Scoring API for the mobile app. Auth is the Firebase ID token, so any origin is allowed.
export const dynamic = "force-dynamic";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: CORS });

const id = z.string().regex(ID_PATTERN);
const bodySchema = z.object({
  setId: id,
  answers: z
    .array(z.object({ questionId: id, choice: z.number().int().min(-1).max(3) }))
    .min(1)
    .max(50)
    .refine((a) => new Set(a.map((x) => x.questionId)).size === a.length, "Duplicate questionId."),
  name: z.string().max(500).optional(),
  photo: z.string().max(2000).nullable().optional(),
});

/** Strips control characters and collapses whitespace; caps at 60 chars. */
function cleanName(value: string | undefined): string {
  return (value ?? "").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);
}
function cleanPhoto(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  if (!/^https?:\/\/[^\s"'<>]+$/i.test(v)) return null;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? v : null;
  } catch {
    return null;
  }
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: Record<string, unknown>,
  ) {
    super(String(body.error));
  }
}

export async function POST(request: NextRequest) {
  const match = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "");
  if (!match) return json({ error: "unauthorized" }, 401);
  let uid: string;
  let tokenName: string | undefined;
  try {
    const decoded = await adminAuth().verifyIdToken(match[1]!, true);
    uid = decoded.uid;
    tokenName = typeof decoded.name === "string" ? decoded.name : undefined;
  } catch {
    return json({ error: "unauthorized" }, 401);
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return json({ error: "invalid_body", detail: parsed.error.issues[0]?.message ?? "" }, 400);
  const { setId, answers } = parsed.data;

  const db = adminDb();
  const setSnap = await db.collection("triviaSets").doc(setId).get();
  if (!setSnap.exists || setSnap.get("published") !== true) return json({ error: "set_not_found" }, 404);
  const retryable = setSnap.get("retryable") !== false;

  const questionSnaps = await db.getAll(...answers.map((a) => db.collection("triviaQuestions").doc(a.questionId)));
  const correct: Record<string, number> = {};
  let score = 0;
  for (const [i, snap] of questionSnaps.entries()) {
    const answer = snap.get("answer");
    if (!snap.exists || snap.get("published") !== true || snap.get("setId") !== setId || typeof answer !== "number") {
      return json({ error: "invalid_body", detail: `Unknown question ${answers[i]!.questionId}.` }, 400);
    }
    correct[snap.id] = answer;
    if (answers[i]!.choice === answer) score++;
  }
  const total = answers.length;

  // Active cycle: startAt <= now < endAt (cycles never overlap, so at most one).
  const now = Timestamp.now();
  const cycleSnap = await db.collection("leaderboardCycles").where("endAt", ">", now).get();
  const cycleDoc = cycleSnap.docs.find((d) => (d.get("startAt") as Timestamp).toMillis() <= now.toMillis()) ?? null;
  const cycle = cycleDoc ? { id: cycleDoc.id, title: String(cycleDoc.get("title") ?? "") } : null;

  try {
    const pointsAdded = await db.runTransaction(async (tx) => {
      const resultRef = db.collection("userSetResults").doc(`${uid}_${setId}`);
      const entryRef = cycle ? db.collection("leaderboardCycles").doc(cycle.id).collection("entries").doc(uid) : null;
      const [resultSnap, entrySnap] = await Promise.all([tx.get(resultRef), entryRef ? tx.get(entryRef) : Promise.resolve(null)]);

      const prevBest = resultSnap.exists ? Number(resultSnap.get("bestScore") ?? 0) : 0;
      if (resultSnap.exists && !retryable) throw new HttpError(409, { error: "already_played", bestScore: prevBest });

      let added = 0;
      if (entryRef && entrySnap) {
        const bests = (entrySnap.exists ? entrySnap.get("bests") : null) as Record<string, number> | null;
        const oldBest = typeof bests?.[setId] === "number" ? bests[setId] : 0;
        added = Math.max(0, score - oldBest);
        const name = cleanName(parsed.data.name) || cleanName(tokenName) || String(entrySnap.get("name") ?? "") || "Member";
        const photo = parsed.data.photo === undefined && entrySnap.exists ? ((entrySnap.get("photo") as string | null) ?? null) : cleanPhoto(parsed.data.photo);
        if (entrySnap.exists) {
          tx.update(entryRef, {
            name,
            photo,
            points: FieldValue.increment(added),
            bests: { ...(bests ?? {}), [setId]: Math.max(oldBest, score) },
            updatedAt: FieldValue.serverTimestamp(),
          });
        } else {
          tx.create(entryRef, { uid, name, photo, points: added, bests: { [setId]: score }, updatedAt: FieldValue.serverTimestamp() });
        }
      }

      tx.create(db.collection("triviaAttempts").doc(), {
        uid,
        setId,
        cycleId: cycle?.id ?? null,
        questionIds: answers.map((a) => a.questionId),
        answers: answers.map((a) => a.choice),
        score,
        total,
        pointsAdded: added,
        createdAt: FieldValue.serverTimestamp(),
      });
      tx.set(resultRef, {
        uid,
        setId,
        attempts: (resultSnap.exists ? Number(resultSnap.get("attempts") ?? 0) : 0) + 1,
        bestScore: Math.max(prevBest, score),
        bestTotal: resultSnap.exists && prevBest >= score ? Number(resultSnap.get("bestTotal") ?? total) : total,
        lastScore: score,
        lastTotal: total,
        lastAt: FieldValue.serverTimestamp(),
      });
      return added;
    });
    return json({ score, total, pointsAdded, cycle, correct });
  } catch (error) {
    if (error instanceof HttpError) return json(error.body, error.status);
    console.error("trivia attempt failed", error);
    return json({ error: "server_error" }, 500);
  }
}
