import Link from "next/link";
import { listCycles } from "@/lib/cycles";
import { cycleStatus, formatLagos, type CycleStatus } from "@/lib/leaderboard";
import { requireAdminPage } from "@/lib/session";

const pill: Record<CycleStatus, string> = {
  Active: "pill live",
  Upcoming: "pill sched",
  Ended: "pill",
};

export default async function LeaderboardPage() {
  await requireAdminPage();
  const cycles = await listCycles();
  const now = Date.now();
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Leaderboard cycles</h1>
          <p className="muted">Members earn points for trivia played during the active cycle. Times shown in Lagos time (WAT).</p>
        </div>
        <Link href="/leaderboard/new" className="btn gold">+ New cycle</Link>
      </header>
      {cycles.length === 0 ? (
        <div className="card empty">No cycles yet.</div>
      ) : (
        <div className="rows">
          {cycles.map((c) => {
            const status = cycleStatus(c.startMs, c.endMs, now);
            return (
              <Link key={c.id} href={`/leaderboard/${c.id}`} className="row">
                <div className="row-main">
                  <div className="row-title">{c.title || "(untitled)"}</div>
                  <div className="muted small">{formatLagos(c.startMs)} → {formatLagos(c.endMs)}</div>
                </div>
                <span className={pill[status]}>{status}</span>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
