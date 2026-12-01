"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ChurchEvent, Devotional, Sermon, Update, Verse } from "@zion/models";
import { list, type WithId } from "@/lib/firebase-client";
import { addDays, niceDate, todayKey } from "@/lib/dates";

interface OverviewData {
  devotionals: WithId<Devotional>[];
  updates: WithId<Update>[];
  sermons: WithId<Sermon>[];
  events: WithId<ChurchEvent>[];
  verses: WithId<Verse>[];
}

interface Task {
  text: string;
  go: string;
  urgent?: boolean;
}

// At-a-glance: what's live today and what needs doing this week.
export default function OverviewPage() {
  const router = useRouter();
  const go = (key: string) => router.push(`/${key}`);
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    Promise.all([
      list("devotionals").catch(() => []),
      list("updates").catch(() => []),
      list("sermons").catch(() => []),
      list("events").catch(() => []),
      list("verses").catch(() => []),
    ]).then(([devotionals, updates, sermons, events, verses]) => setData({ devotionals, updates, sermons, events, verses }));
  }, []);

  if (!data) return <p className="muted">Loading…</p>;
  const today = todayKey();
  const live = (x: { published: boolean; date?: string }) => x.published && (!x.date || x.date <= today);
  const devByDate: Record<string, WithId<Devotional>> = Object.fromEntries(
    data.devotionals.filter((d) => d.published && d.date).map((d) => [d.date, d]),
  );
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const covered = week.filter((d) => devByDate[d]).length;
  const todayDev = devByDate[today];
  const latest = <T extends { published: boolean; date?: string }>(arr: T[]): T | undefined =>
    arr.filter(live).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const lastUpdate = latest(data.updates);
  const lastSermon = latest(data.sermons);
  const daysSince = (d: string | undefined) => (d ? Math.round((new Date(today).getTime() - new Date(d).getTime()) / 86400000) : null);
  const verses = data.verses.filter((v) => v.published).length;
  const upcoming = data.events
    .filter((e) => e.published && String(e.endDate || e.date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  const tasks = [
    !todayDev && { text: "No devotional for today — an evergreen one is showing.", go: "devotionals", urgent: true },
    covered < 7 && { text: `${7 - covered} of the next 7 days have no devotional yet.`, go: "devotionals" },
    (daysSince(lastUpdate?.date) ?? 99) > 7 && { text: "No weekly update in the last 7 days.", go: "updates" },
    (daysSince(lastSermon?.date) ?? 99) > 7 && { text: "No sermon posted in the last 7 days.", go: "sermons" },
    verses < 40 && { text: `Scripture bank has ${verses} verses — goal is 40.`, go: "verses" },
  ].filter((t): t is Task => Boolean(t));

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Overview</h1>
          <p className="muted">{niceDate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
      </header>

      <div className="grid3">
        <button className="card stat" onClick={() => go("devotionals")}>
          <div className="eyebrow">Today&apos;s devotional</div>
          <div className="stat-big">{todayDev ? todayDev.title : "Not set"}</div>
          <div className="muted small">{todayDev ? todayDev.reference : "Tap to write today's"}</div>
        </button>
        <button className="card stat" onClick={() => go("devotionals")}>
          <div className="eyebrow">Next 7 days</div>
          <div className="week">
            {week.map((d) => <span key={d} className={`dot ${devByDate[d] ? "on" : ""}`} title={niceDate(d)}>{niceDate(d, { weekday: "narrow" })}</span>)}
          </div>
          <div className="muted small">{covered}/7 written</div>
        </button>
        <button className="card stat" onClick={() => go("verses")}>
          <div className="eyebrow">Scripture bank</div>
          <div className="stat-big">{verses}<span className="muted"> / 40</span></div>
          <div className="muted small">rotating verses</div>
        </button>
      </div>

      <h2>To do</h2>
      {tasks.length === 0 ? (
        <div className="card empty">All caught up. ✦</div>
      ) : (
        <div className="rows">
          {tasks.map((t, i) => (
            <button key={i} className="row" onClick={() => go(t.go)}>
              <div className="row-main"><div className="row-title">{t.text}</div></div>
              <span className={`pill ${t.urgent ? "warn" : ""}`}>Open →</span>
            </button>
          ))}
        </div>
      )}

      <div className="grid2">
        <div>
          <h2>Latest live</h2>
          <div className="rows">
            <div className="row static"><div className="row-main"><div className="row-title">{lastUpdate?.title || "No updates yet"}</div><div className="muted small">Update · {lastUpdate?.date || "—"}</div></div></div>
            <div className="row static"><div className="row-main"><div className="row-title">{lastSermon?.title || "No sermons yet"}</div><div className="muted small">Sermon · {lastSermon?.date || "—"}</div></div></div>
          </div>
        </div>
        <div>
          <h2>Upcoming events</h2>
          <div className="rows">
            {upcoming.length === 0 && <div className="row static"><div className="row-main muted">None scheduled.</div></div>}
            {upcoming.slice(0, 4).map((e) => (
              <div key={e.id} className="row static"><div className="row-main"><div className="row-title">{e.title}</div><div className="muted small">{niceDate(e.date)}</div></div></div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
