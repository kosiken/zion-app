"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Devotional } from "@zion/models";
import { list, type WithId } from "@/lib/firebase-client";
import { addDays, niceDate, todayKey, words } from "@/lib/dates";
import { StatusPill, Toast, useToast } from "@/components/admin-ui";
import DevotionalEditor, { type DevotionalDraft } from "@/components/DevotionalEditor";

const DAYS_AHEAD = 14;

export default function DevotionalsPage() {
  const [items, setItems] = useState<WithId<Devotional>[] | null>(null);
  const [editing, setEditing] = useState<DevotionalDraft | null>(null);
  const [toast, show] = useToast();

  const load = useCallback(async () => {
    try {
      setItems(await list("devotionals"));
    } catch {
      setItems([]);
      show("Couldn't load devotionals — check your connection.", "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void load(); }, [load]);

  const byDate = useMemo<Record<string, WithId<Devotional>>>(
    () => Object.fromEntries((items || []).filter((d) => d.date).map((d) => [d.date, d])),
    [items],
  );
  const evergreen = (items || []).filter((d) => !d.date);
  const today = todayKey();
  const upcoming = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));
  const past = (items || []).filter((d) => d.date && d.date < today).sort((a, b) => b.date.localeCompare(a.date));

  if (editing) {
    return (
      <>
        <DevotionalEditor
          initial={editing}
          taken={byDate}
          onClose={() => setEditing(null)}
          onSaved={(m) => { show(m); setEditing(null); void load(); }}
          onError={(m) => show(m, "error")}
        />
        <Toast toast={toast} />
      </>
    );
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Dear Christlike</h1>
          <p className="muted">
            One devotional a day. Each is shown in the app on its date and named in that morning&apos;s 6 AM notification.
            Write ahead — anything dated in the future stays hidden until its day. Days left empty fall back to an
            evergreen devotional so nobody ever sees a blank screen.
          </p>
        </div>
        <button className="btn gold" onClick={() => setEditing({ date: nextEmpty(upcoming, byDate) })}>+ Write devotional</button>
      </header>

      {items === null ? <p className="muted">Loading…</p> : (
        <>
          <h2>Next {DAYS_AHEAD} days</h2>
          <div className="rows">
            {upcoming.map((d) => {
              const x = byDate[d];
              return (
                <button key={d} className={`row ${x ? "" : "row-empty"}`} onClick={() => setEditing(x || { date: d })}>
                  <div className="row-date">
                    <div className="row-day">{niceDate(d, { weekday: "short" })}</div>
                    <div className="row-num">{niceDate(d, { day: "numeric", month: "short" })}</div>
                  </div>
                  <div className="row-main">
                    <div className="row-title">{x ? x.title : d === today ? "Nothing for today yet — an evergreen devotional is showing" : "Empty — tap to write"}</div>
                    {x && <div className="muted small">{x.reference} · {Math.max(1, Math.ceil(words(x.verse, x.body, x.confession, x.prayer) / 200))} min read</div>}
                  </div>
                  {x ? <StatusPill item={x} /> : <span className={`pill ${d === today ? "warn" : ""}`}>{d === today ? "Needs one" : "Empty"}</span>}
                </button>
              );
            })}
          </div>

          <h2>Evergreen (undated) — {evergreen.length}</h2>
          <p className="muted small">Used on any day without a dated devotional, rotating through the list.</p>
          <div className="rows">
            {evergreen.map((x) => (
              <button key={x.id} className="row" onClick={() => setEditing(x)}>
                <div className="row-main"><div className="row-title">{x.title}</div><div className="muted small">{x.reference}</div></div>
                <StatusPill item={x} />
              </button>
            ))}
            <button className="row row-empty" onClick={() => setEditing({ date: "" })}><div className="row-main"><div className="row-title">+ Add an evergreen devotional</div></div></button>
          </div>

          {past.length > 0 && (
            <>
              <h2>Earlier</h2>
              <div className="rows">
                {past.slice(0, 60).map((x) => (
                  <button key={x.id} className="row" onClick={() => setEditing(x)}>
                    <div className="row-date"><div className="row-num">{niceDate(x.date, { day: "numeric", month: "short", year: "numeric" })}</div></div>
                    <div className="row-main"><div className="row-title">{x.title}</div><div className="muted small">{x.reference}</div></div>
                    <StatusPill item={x} />
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      <Toast toast={toast} />
    </section>
  );
}

function nextEmpty(days: string[], byDate: Record<string, unknown>): string {
  return days.find((d) => !byDate[d]) || days[0];
}
