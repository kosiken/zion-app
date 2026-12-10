// Public Roots certificate check (port of admin/public/verify.html). The certificate QR opens /verify?c=NUMBER.
// Reads certificates/{number} with the Admin SDK on the server, so it works without client JS.
import type { Metadata } from "next";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { CERT_NUMBER, COURSE_NAMES } from "@/lib/roots";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Verify a Roots certificate · Zion, The City of God" };

type Result =
  | { kind: "empty" }
  | { kind: "bad"; num: string }
  | { kind: "missing"; num: string }
  | { kind: "error" }
  | { kind: "found"; num: string; name: string; course: string; when: string; confirmed: boolean };

async function lookup(raw: string): Promise<Result> {
  const num = raw.trim().toUpperCase();
  if (!num) return { kind: "empty" };
  if (!CERT_NUMBER.test(num)) return { kind: "bad", num };
  try {
    const snap = await adminDb().collection("certificates").doc(num).get();
    if (!snap.exists) return { kind: "missing", num };
    const d = snap.data() ?? {};
    const ms = d.issuedAt instanceof Timestamp ? d.issuedAt.toMillis() : Number(d.issuedAt) || 0;
    const when = ms ? new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }) : "";
    return { kind: "found", num, name: String(d.name ?? ""), course: String(d.course ?? ""), when, confirmed: d.confirmed === true };
  } catch {
    return { kind: "error" };
  }
}

const C = { ok: "var(--ok)", bad: "var(--danger)", wait: "var(--sand)" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ c?: string | string[] }> }) {
  const c = (await searchParams).c;
  const q = Array.isArray(c) ? c[0] ?? "" : c ?? "";
  const r = await lookup(q);
  const status = { fontWeight: 700, fontSize: 18 } as const;
  const meta = { color: "var(--sage)", fontSize: 14 } as const;

  return (
    <main className="center-screen" style={{ placeItems: "start center", padding: "40px 22px" }}>
      <div style={{ width: "100%", maxWidth: 480, textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/app-assets/logo-white.png" alt="Zion, The City of God" style={{ width: 120 }} />
        <div style={{ letterSpacing: ".22em", fontSize: 11, color: "var(--sand)", fontWeight: 700, marginTop: 18 }}>ROOTS ACADEMY</div>
        <h1 style={{ fontFamily: "var(--display)", fontWeight: "normal", fontSize: 26, margin: "8px 0 24px" }}>Certificate check</h1>
        <div className="card" style={{ padding: 22 }}>
          {r.kind === "empty" && <span style={meta}>Enter a certificate number below.</span>}
          {r.kind === "bad" && <div style={{ ...status, color: C.bad }}>That doesn&apos;t look like a Roots certificate number.</div>}
          {r.kind === "missing" && (<><div style={{ ...status, color: C.bad }}>No certificate found</div><div style={meta}>{r.num}</div></>)}
          {r.kind === "error" && <div style={{ ...status, color: C.bad }}>Couldn&apos;t check right now — try again.</div>}
          {r.kind === "found" && (
            <>
              <div style={{ ...status, color: r.confirmed ? C.ok : C.wait }}>
                {r.confirmed ? "✓ Genuine — confirmed by Zion" : "Issued by the Zion app · awaiting confirmation by the Roots team"}
              </div>
              <div style={{ fontFamily: "var(--display)", fontSize: 26, color: "var(--sand)", margin: "10px 0 4px" }}>{r.name}</div>
              <div style={meta}>{COURSE_NAMES[r.course] || "Roots course"}{r.when ? ` · ${r.when}` : ""}</div>
              <div style={meta}>No. {r.num}</div>
              {r.course === "101" && r.confirmed && <div style={meta}>Meets the Roots 101 requirement to serve as a worker in Zion.</div>}
            </>
          )}
        </div>
        <form method="get" action="/verify" style={{ marginTop: 22, display: "flex", gap: 8 }}>
          <input name="c" defaultValue={q} placeholder="ZR101-2026-XXXXXX" autoComplete="off" style={{ flex: 1 }} />
          <button className="btn gold">Check</button>
        </form>
        <p style={{ color: "var(--sage)", fontSize: 13, marginTop: 26 }}>
          Roots certificates are issued by the Zion app when a member completes a course, and confirmed by the Roots team.
        </p>
      </div>
    </main>
  );
}
