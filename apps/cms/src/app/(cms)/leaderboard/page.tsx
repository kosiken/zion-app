import Link from "next/link";
import { listCycles } from "@/lib/cycles";
import { cycleStatus, formatLagos, type CycleStatus } from "@/lib/leaderboard";
import { requireEditorPage } from "@/lib/session";

const pill: Record<CycleStatus, string> = {
  Active: "border border-success/40 bg-success/15 text-success",
  Upcoming: "border border-border-accent bg-surface-raised text-accent",
  Ended: "border border-border bg-surface-raised text-secondary",
};

export default async function LeaderboardPage() {
  await requireEditorPage();
  const cycles = await listCycles();
  const now = Date.now();
  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-title-sm text-primary">Leaderboard cycles</h1>
        <Link href="/leaderboard/new" className="btn">New cycle</Link>
      </div>
      <p className="mb-2 text-sm text-secondary">Members earn points for trivia played during the active cycle. Times shown in Lagos time (WAT).</p>
      <ul className="divide-y divide-border">
        {cycles.map((c) => {
          const status = cycleStatus(c.startMs, c.endMs, now);
          return (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2">
              <Link href={`/leaderboard/${c.id}`} className="min-w-0 flex-1 hover:underline">
                <span className="block truncate text-sm font-medium">{c.title || "(untitled)"}</span>
                <span className="block text-xs text-muted">{formatLagos(c.startMs)} → {formatLagos(c.endMs)}</span>
              </Link>
              <span className={`rounded-pill px-2 py-0.5 font-medium text-xs ${pill[status]}`}>{status}</span>
            </li>
          );
        })}
        {cycles.length === 0 && <li className="py-6 text-center text-sm text-muted">No cycles yet.</li>}
      </ul>
    </section>
  );
}
