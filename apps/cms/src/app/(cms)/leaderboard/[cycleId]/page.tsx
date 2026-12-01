import Link from "next/link";
import { notFound } from "next/navigation";
import { ID_PATTERN } from "@/lib/content";
import { loadCycle, loadStandings } from "@/lib/cycles";
import { cycleStatus, formatLagos, msToLagosInput } from "@/lib/leaderboard";
import { requireAdminPage } from "@/lib/session";
import { CycleForm } from "@/components/CycleForm";

export default async function CyclePage({ params }: { params: Promise<{ cycleId: string }> }) {
  const { cycleId } = await params;
  if (!ID_PATTERN.test(cycleId)) notFound();
  await requireAdminPage();
  const [cycle, standings] = await Promise.all([loadCycle(cycleId), loadStandings(cycleId)]);
  if (!cycle) notFound();
  const status = cycleStatus(cycle.startMs, cycle.endMs);
  return (
    <>
      <header className="page-head">
        <div>
          <Link href="/leaderboard" className="link">← Leaderboard</Link>
          <h1>{cycle.title || "Edit cycle"}</h1>
          <p className="muted">
            {status} · {formatLagos(cycle.startMs)} → {formatLagos(cycle.endMs)}
          </p>
        </div>
      </header>
      <CycleForm
        key={`${cycle.startMs}-${cycle.endMs}`}
        id={cycle.id}
        initial={{ title: cycle.title, startAt: msToLagosInput(cycle.startMs), endAt: msToLagosInput(cycle.endMs) }}
        status={status}
      />
      <section style={{ marginTop: 28 }}>
        <header className="page-head">
          <div>
            <h2>Standings</h2>
            <p className="muted">Ties share a rank (within a tie, the member whose entry changed least recently is listed first).</p>
          </div>
        </header>
        {standings.length === 0 ? (
          <div className="card empty">No points yet.</div>
        ) : (
          <div className="rows">
            {standings.map((s) => (
              <div key={s.uid} className="row static">
                <span className="row-num muted" style={{ width: 32 }}>{s.rank}</span>
                <div className="row-main">
                  <div className="row-title">{s.name || "(no name)"}</div>
                  <div className="muted small">{s.uid}</div>
                </div>
                <span className="muted small">{s.setsPlayed} sets played</span>
                <span className="pill sched">{s.points} pts</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
