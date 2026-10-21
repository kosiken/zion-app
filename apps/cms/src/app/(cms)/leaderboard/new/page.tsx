import Link from "next/link";
import { msToLagosInput } from "@/lib/leaderboard";
import { requireEditorPage } from "@/lib/session";
import { CycleForm } from "@/components/CycleForm";

export default async function NewCyclePage() {
  await requireEditorPage();
  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <Link href="/leaderboard" className="text-sm text-secondary hover:text-accent hover:underline">← Leaderboard</Link>
      <h1 className="mb-4 mt-1 font-display text-title-sm text-primary">New cycle</h1>
      <CycleForm id={null} initial={{ title: "", startAt: "", endAt: "" }} status={null} />
      <p className="mt-3 text-xs text-muted">Current Lagos time: {msToLagosInput(Date.now()).replace("T", " ")}</p>
    </section>
  );
}
