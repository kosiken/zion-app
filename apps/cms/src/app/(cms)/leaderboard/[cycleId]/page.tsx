import Link from "next/link";
import { notFound } from "next/navigation";
import { ID_PATTERN } from "@/lib/content";
import { loadCycle, loadStandings } from "@/lib/cycles";
import { cycleStatus, formatLagos, msToLagosInput } from "@/lib/leaderboard";
import { requireEditorPage } from "@/lib/session";
import { CycleForm } from "@/components/CycleForm";

export default async function CyclePage({ params }: { params: Promise<{ cycleId: string }> }) {
  const { cycleId } = await params;
  if (!ID_PATTERN.test(cycleId)) notFound();
  await requireEditorPage();
  const [cycle, standings] = await Promise.all([loadCycle(cycleId), loadStandings(cycleId)]);
  if (!cycle) notFound();
  const status = cycleStatus(cycle.startMs, cycle.endMs);
  return (
    <div className="space-y-4">
      <section className="rounded-card border border-border bg-surface p-5">
        <Link href="/leaderboard" className="text-sm text-secondary hover:text-accent hover:underline">← Leaderboard</Link>
        <h1 className="mt-1 font-display text-title-sm text-primary">{cycle.title || "Edit cycle"}</h1>
        <p className="mb-4 text-sm text-secondary">
          {status} · {formatLagos(cycle.startMs)} → {formatLagos(cycle.endMs)}
        </p>
        <CycleForm
          key={`${cycle.startMs}-${cycle.endMs}`}
          id={cycle.id}
          initial={{ title: cycle.title, startAt: msToLagosInput(cycle.startMs), endAt: msToLagosInput(cycle.endMs) }}
          status={status}
        />
      </section>
      <section className="rounded-card border border-border bg-surface p-5">
        <h2 className="mb-3 font-display text-title-sm text-primary">Standings</h2>
        {standings.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">No points yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3 text-right">Points</th>
                  <th className="py-2 text-right">Sets played</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {standings.map((s) => (
                  <tr key={s.uid}>
                    <td className="py-2 pr-3 text-secondary">{s.rank}</td>
                    <td className="py-2 pr-3">
                      {s.name || "(no name)"}
                      <span className="block text-xs text-muted">{s.uid}</span>
                    </td>
                    <td className="py-2 pr-3 text-right font-body-medium">{s.points}</td>
                    <td className="py-2 text-right text-secondary">{s.setsPlayed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted">Ties share a rank (within a tie, the member whose entry changed least recently is listed first).</p>
      </section>
    </div>
  );
}
