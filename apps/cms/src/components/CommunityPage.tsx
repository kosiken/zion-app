"use client";
// Moderate the Your Tribe feed and tune community notifications (port of admin/src/pages/Community.jsx).
import { useEffect, useState } from "react";
import { collection, doc, getDocs, limit, orderBy, query, updateDoc } from "firebase/firestore";
import type { Activity, ActivityType, CommunitySettings } from "@zion/models";
import { db, getSettings, saveSettings, type WithId } from "@/lib/firebase-client";
import { Toast, useToast } from "@/components/admin-ui";
import { todayKey } from "@/lib/dates";

const LABEL: Record<ActivityType, string> = {
  devotional: "finished today's devotional",
  study: "logged a Bible study",
  prayer: "prayed",
  all_three: "completed all three 🏆",
  streak: "hit a streak 🔥",
  joined: "joined the app",
};

const DEFAULTS: CommunitySettings = { enabled: true, maxPerDay: 3, quietStart: "21:30", quietEnd: "06:00", nudges: true, amenMaxPerDay: 5 };

/** Form state: selects hand back strings until save converts them. */
type CommunityForm = Omit<CommunitySettings, "maxPerDay" | "amenMaxPerDay"> & {
  maxPerDay: number | string;
  amenMaxPerDay: number | string;
};

type Row = WithId<Partial<Activity>>;

export function CommunityPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [cfg, setCfg] = useState<CommunityForm | null>(null);
  const [toast, show] = useToast();

  const load = async () => {
    try {
      const snap = await getDocs(query(collection(db(), "activity"), orderBy("createdAt", "desc"), limit(150)));
      setRows(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Partial<Activity>) })));
    } catch {
      setRows([]);
      show("Couldn't load the feed.", "error");
    }
  };
  useEffect(() => {
    void load();
    getSettings().then((s) => setCfg({ ...DEFAULTS, ...(s.community || {}) })).catch(() => setCfg(DEFAULTS));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleHidden = async (a: Row) => {
    try {
      await updateDoc(doc(db(), "activity", a.id), { hidden: !a.hidden });
      show(a.hidden ? "Shown again in the app." : "Hidden from the app.");
      void load();
    } catch { show("Couldn't update.", "error"); }
  };

  const saveCfg = async () => {
    if (!cfg) return;
    const max = Number(cfg.maxPerDay);
    if (!(max >= 0 && max <= 10)) return show("Daily limit should be 0–10.", "error");
    try {
      await saveSettings({ community: { ...cfg, maxPerDay: max, amenMaxPerDay: Number(cfg.amenMaxPerDay) || 5 } });
      show("Saved. Takes effect for the next notification.");
    } catch { show("Couldn't save.", "error"); }
  };

  const today = todayKey();
  const todayRows = (rows || []).filter((r) => r.day === today && !r.hidden);
  const count = (t: ActivityType) => new Set(todayRows.filter((r) => r.type === t).map((r) => r.uid)).size;

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Your Tribe</h1>
          <p className="muted">
            What members are doing in the app, as everyone sees it. Hide anything that shouldn't be there. Only first
            names and activity types are shared — never journal or note content.
          </p>
        </div>
      </header>

      <div className="grid3">
        <div className="card stat"><div className="eyebrow">Read today</div><div className="stat-big">{count("devotional")}</div></div>
        <div className="card stat"><div className="eyebrow">Studied today</div><div className="stat-big">{count("study")}</div></div>
        <div className="card stat"><div className="eyebrow">Prayed today</div><div className="stat-big">{count("prayer")}</div></div>
      </div>

      <h2>Community notifications</h2>
      {cfg && (
        <div className="card form grid2">
          <label className="check"><input type="checkbox" checked={!!cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} /> Send community notifications</label>
          <label className="check"><input type="checkbox" checked={!!cfg.nudges} onChange={(e) => setCfg({ ...cfg, nudges: e.target.checked })} /> Daily nudges (12:00 devotional · 19:00 Bible study)</label>
          <label className="field"><span className="field-label">Most per person per day</span>
            <select value={cfg.maxPerDay} onChange={(e) => setCfg({ ...cfg, maxPerDay: e.target.value })}>
              {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 0 ? "Off" : n}</option>)}
            </select>
          </label>
          <label className="field"><span className="field-label">Quiet hours (Lagos time)</span>
            <div className="inline">
              <input type="time" value={cfg.quietStart} onChange={(e) => setCfg({ ...cfg, quietStart: e.target.value })} /> to
              <input type="time" value={cfg.quietEnd} onChange={(e) => setCfg({ ...cfg, quietEnd: e.target.value })} />
            </div>
          </label>
          <p className="muted small">
            Sent to everyone: “all three done”, streaks of 7+ days, new members. Everyday reads are grouped into the daily
            nudges, which only go to people who haven't done it yet. Reactions (👋 wave, 🔥 hype, 🙌 celebrate, ✨ cheer, 💡 inspired, 🙏 pray with) notify the person (1st, then 5, 10, 25…).
          </p>
          <div><button className="btn gold" onClick={saveCfg}>Save</button></div>
        </div>
      )}

      <h2>Recent activity</h2>
      {rows === null ? <p className="muted">Loading…</p> : rows.length === 0 ? (
        <div className="card empty">No activity yet. It appears here as members read, study and pray.</div>
      ) : (
        <div className="rows">
          {rows.map((a) => (
            <div key={a.id} className={`row static ${a.hidden ? "row-empty" : ""}`}>
              <div className="row-main">
                <div className="row-title"><b>{a.name}</b> {(a.type && LABEL[a.type]) || a.type}{a.type === "streak" ? ` (${a.detail} days)` : a.detail && a.type === "study" ? ` — ${a.detail}` : ""}</div>
                <div className="muted small">{a.createdAt?.toDate ? a.createdAt.toDate().toLocaleString() : a.day} · reactions {a.amens || 0}</div>
              </div>
              <button className={`pill ${a.hidden ? "warn" : ""}`} onClick={() => toggleHidden(a)}>{a.hidden ? "Hidden — show" : "Hide"}</button>
            </div>
          ))}
        </div>
      )}
      <Toast toast={toast} />
    </section>
  );
}
