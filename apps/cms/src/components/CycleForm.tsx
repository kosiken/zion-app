"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteCycle, endCycleNow, saveCycle } from "@/app/leaderboard-actions";
import { cycleSchema, type CycleInput, type CycleStatus } from "@/lib/leaderboard";

export function CycleForm({ id, initial, status }: { id: string | null; initial: CycleInput; status: CycleStatus | null }) {
  const [values, setValues] = useState<CycleInput>(initial);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const started = status === "Active" || status === "Ended";

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const checked = cycleSchema.safeParse(values);
    if (!checked.success) {
      setMessage(checked.error.issues[0]?.message ?? "Invalid input.");
      return;
    }
    startTransition(async () => {
      const result = await saveCycle(id, values);
      if (!result.ok) return setMessage(result.error);
      setMessage(result.message);
      if (!id && result.id) router.replace(`/leaderboard/${result.id}`);
      else router.refresh();
    });
  }

  function run(action: () => Promise<{ ok: true; message: string } | { ok: false; error: string }>, after?: () => void) {
    startTransition(async () => {
      const result = await action();
      setMessage(result.ok ? result.message : result.error);
      if (result.ok && after) after();
      else router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm">
        Title
        <input className="input mt-1" value={values.title} placeholder="e.g. November 2026" onChange={(e) => setValues({ ...values, title: e.target.value })} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          Starts
          <input
            className="input mt-1"
            type="datetime-local"
            value={values.startAt}
            disabled={started}
            onChange={(e) => setValues({ ...values, startAt: e.target.value })}
          />
          {started && <span className="mt-1 block text-xs text-muted">Locked: the cycle has started.</span>}
        </label>
        <label className="block text-sm">
          Ends
          <input className="input mt-1" type="datetime-local" value={values.endAt} onChange={(e) => setValues({ ...values, endAt: e.target.value })} />
        </label>
      </div>
      <p className="text-xs text-muted">Times are Lagos time (WAT, UTC+1). Points count from start up to, but not including, the end. Cycles can&apos;t overlap.</p>
      {message && <p className="text-sm text-secondary" role="status">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        {id && status === "Active" && (
          <button
            type="button"
            className="btn-secondary"
            disabled={pending}
            onClick={() => {
              if (confirm("End this cycle now? No more points will count towards it.")) run(() => endCycleNow(id));
            }}
          >
            End now
          </button>
        )}
        {id && status === "Upcoming" && (
          <button
            type="button"
            className="btn-secondary"
            disabled={pending}
            onClick={() => {
              if (confirm("Delete this upcoming cycle?")) run(() => deleteCycle(id), () => router.replace("/leaderboard"));
            }}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}
