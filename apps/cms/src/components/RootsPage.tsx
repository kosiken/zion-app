"use client";
// Roots Academy (port of admin/src/pages/Roots.jsx): the Roots team edits Roots 101 (lessons, notes, quizzes,
// final test), schedules each week's live class and confirms certificates. Saved to rootsCourses/101 through
// server actions. The app uses it once "Published" is ticked; until then it keeps its built-in copy.
import { useEffect, useMemo, useState } from "react";
import { COURSE_101 } from "@/data/roots";
import { listCertificates, loadRootsCourse, saveRootsCourse, setCertificateConfirmed } from "@/app/roots-actions";
import { Toast, useToast, type ToastKind } from "@/components/admin-ui";
import type { Certificate, RootsClass, RootsCourse, RootsQuestion, RootsWeek } from "@/lib/roots";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const builtIn = (): RootsCourse => ({ ...clone(COURSE_101), published: false });
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}`;
type Show = (msg: string, kind?: ToastKind) => void;
type Tab = "content" | "final" | "schedule" | "certs";

export function RootsPage() {
  const [course, setCourse] = useState<RootsCourse | null>(null);
  const [saved, setSaved] = useState<string | null>(null); // JSON of the last saved copy
  const [tab, setTab] = useState<Tab>("content");
  const [weekIx, setWeekIx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [toast, show] = useToast();

  useEffect(() => {
    loadRootsCourse().then((r) => {
      if (!r.ok) {
        setCourse(builtIn());
        return show("Couldn't load from Firebase. Showing the app's built-in course.", "error");
      }
      const c = r.course ? { ...builtIn(), ...r.course } : builtIn();
      setCourse(c);
      setSaved(r.course ? JSON.stringify(c) : null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = useMemo(() => !!course && JSON.stringify(course) !== saved, [course, saved]);
  if (!course) return <p className="muted">Loading…</p>;

  const set = (fn: (c: RootsCourse) => void) => setCourse((c) => { if (!c) return c; const n = clone(c); fn(n); return n; });

  const problems = () => {
    const out: string[] = [];
    course.weeks.forEach((w) => {
      if (!w.title.trim()) out.push(`Week ${w.n} needs a title`);
      if (!w.lessons.length) out.push(`Week ${w.n} has no lessons`);
      w.lessons.forEach((l, i) => { if (!l.title.trim()) out.push(`Week ${w.n}, lesson ${i + 1} needs a title`); });
      w.quiz.forEach((q, i) => {
        if (!q.q.trim()) out.push(`Week ${w.n} quiz, question ${i + 1} is empty`);
        if (q.options.filter((o) => o.trim()).length < 2) out.push(`Week ${w.n} quiz, question ${i + 1} needs at least 2 answers`);
        if (!q.options[q.answer]?.trim()) out.push(`Week ${w.n} quiz, question ${i + 1}: the correct answer is blank`);
      });
    });
    course.final.forEach((q, i) => { if (!q.q.trim() || !q.options[q.answer]?.trim()) out.push(`Final test, question ${i + 1} is incomplete`); });
    return out;
  };

  const persist = async (publish: boolean) => {
    const p = problems();
    if (p.length) return show(p[0] + (p.length > 1 ? ` (and ${p.length - 1} more)` : ""), "error");
    setBusy(true);
    const data = clone(course);
    data.published = publish;
    // Drop blank answers so the app never shows an empty option.
    const tidy = (q: RootsQuestion): RootsQuestion => {
      const keep = q.options.map((o, i) => [o.trim(), i] as const).filter(([o]) => o);
      return { q: q.q.trim(), options: keep.map(([o]) => o), answer: Math.max(0, keep.findIndex(([, i]) => i === q.answer)) };
    };
    data.weeks.forEach((w) => { w.quiz = w.quiz.map(tidy); w.lessons.forEach((l) => { l.notes = l.notes.map((x) => x.trim()).filter(Boolean); }); });
    data.final = data.final.map(tidy);
    const r = await saveRootsCourse(data);
    if (r.ok) {
      setCourse(data);
      setSaved(JSON.stringify(data));
      show(r.message);
    } else show(r.error, "error");
    setBusy(false);
  };

  const tabs: [Tab, string][] = [["content", "Lessons & quizzes"], ["final", "Final test"], ["schedule", "Class schedule"], ["certs", "Certificates"]];

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Roots Academy</h1>
          <p className="muted">
            Edit Roots 101 lessons, notes, quizzes and the final test, and schedule each week&apos;s live class.{" "}
            {course.published ? <span className="pill live">Published</span> : <span className="pill">Not published · app uses its built-in copy</span>}
            {dirty && <span className="pill warn" style={{ marginLeft: 6 }}>Unsaved changes</span>}
          </p>
        </div>
        <div className="actions">
          <button className="btn" disabled={busy} onClick={() => persist(false)}>Save draft</button>
          <button className="btn gold" disabled={busy} onClick={() => persist(true)}>{course.published ? "Save & publish" : "Publish to the app"}</button>
        </div>
      </header>

      <div className="tabs">
        {tabs.map(([k, l]) => (
          <button key={k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "content" && (
        <>
          <div className="tabs" style={{ flexWrap: "wrap" }}>
            {course.weeks.map((w, i) => (
              <button key={w.id} className={`tab ${weekIx === i ? "active" : ""}`} onClick={() => setWeekIx(i)}>Week {w.n} · {w.title}</button>
            ))}
          </div>
          <WeekEditor key={weekIx} week={course.weeks[weekIx]} update={(fn) => set((c) => fn(c.weeks[weekIx]))} />
          <p className="muted small">
            Tip: in notes, leave an empty line between paragraphs. Start a line with <code>## </code> to make it a subheading.
            Changing a lesson&apos;s text keeps members&apos; progress; deleting a lesson removes it from everyone&apos;s checklist.
          </p>
          <button className="link" onClick={() => { if (confirm("Replace everything here with the app's built-in Roots 101? Unsaved and saved edits will be overwritten when you save.")) setCourse({ ...builtIn(), published: course.published }); }}>
            Reset to the app&apos;s built-in course
          </button>
        </>
      )}

      {tab === "final" && (
        <>
          <p className="muted">Members take the final test after finishing all four weeks. Pass mark 70%, two attempts. Answers are shuffled in the app.</p>
          <Questions list={course.final} update={(fn) => set((c) => fn(c.final))} />
        </>
      )}

      {tab === "schedule" && <Schedule course={course} set={set} />}
      {tab === "certs" && <Certificates show={show} />}
      <Toast toast={toast} />
    </section>
  );
}

function WeekEditor({ week, update }: { week: RootsWeek; update: (fn: (w: RootsWeek) => void) => void }) {
  const [open, setOpen] = useState(0);
  return (
    <>
      <div className="card form">
        <label className="field"><span className="field-label">Week title</span>
          <input value={week.title} onChange={(e) => update((w) => { w.title = e.target.value; })} /></label>
        <label className="field"><span className="field-label">Summary</span>
          <textarea rows={2} value={week.summary} onChange={(e) => update((w) => { w.summary = e.target.value; })} /></label>
        <label className="field"><span className="field-label">Reflection question</span>
          <textarea rows={2} value={week.reflection} onChange={(e) => update((w) => { w.reflection = e.target.value; })} /></label>
      </div>

      <h2>Lessons ({week.lessons.length})</h2>
      {week.lessons.map((l, i) => (
        <div key={l.id} className="card form" style={{ marginBottom: 10 }}>
          <div className="row" style={{ cursor: "pointer" }} onClick={() => setOpen(open === i ? -1 : i)}>
            <span className="row-num">{i + 1}</span>
            <div className="row-main"><div className="row-title">{l.title || "Untitled lesson"}</div>
              <div className="muted small">{l.notes.join(" ").split(/\s+/).filter(Boolean).length} words · {l.scriptures.length} scriptures{l.video ? " · video" : ""}</div></div>
            <span className="muted">{open === i ? "▲" : "▼"}</span>
          </div>
          {open === i && (
            <>
              <div className="grid2">
                <label className="field"><span className="field-label">Lesson title</span>
                  <input value={l.title} onChange={(e) => update((w) => { w.lessons[i].title = e.target.value; })} /></label>
                <label className="field"><span className="field-label">Video link (YouTube etc., optional)</span>
                  <input value={l.video} placeholder="https://" onChange={(e) => update((w) => { w.lessons[i].video = e.target.value.trim(); })} /></label>
              </div>
              <label className="field"><span className="field-label">Scriptures (comma separated, e.g. John 3:16, Romans 10:9)</span>
                <input value={l.scriptures.join(", ")} onChange={(e) => update((w) => { w.lessons[i].scriptures = e.target.value.split(",").map((x) => x.trim()).filter(Boolean); })} /></label>
              <label className="field"><span className="field-label">Teaching notes</span>
                <textarea rows={18} value={l.notes.join("\n\n")} onChange={(e) => update((w) => { w.lessons[i].notes = e.target.value.split(/\n\s*\n/); })} /></label>
              <label className="field"><span className="field-label">This week&apos;s action</span>
                <input value={l.action} onChange={(e) => update((w) => { w.lessons[i].action = e.target.value; })} /></label>
              <div className="actions">
                <button className="btn" disabled={i === 0} onClick={() => { update((w) => { const [x] = w.lessons.splice(i, 1); w.lessons.splice(i - 1, 0, x); }); setOpen(i - 1); }}>Move up</button>
                <button className="btn" disabled={i === week.lessons.length - 1} onClick={() => { update((w) => { const [x] = w.lessons.splice(i, 1); w.lessons.splice(i + 1, 0, x); }); setOpen(i + 1); }}>Move down</button>
                <button className="btn" onClick={() => { if (confirm(`Delete “${l.title}”?`)) update((w) => { w.lessons.splice(i, 1); }); }}>Delete lesson</button>
              </div>
            </>
          )}
        </div>
      ))}
      <button className="btn" onClick={() => { update((w) => { w.lessons.push({ id: newId(w.id), title: "New lesson", minutes: 12, video: "", scriptures: [], notes: [""], action: "" }); }); setOpen(week.lessons.length); }}>+ Add lesson</button>

      <h2>Week {week.n} quiz ({week.quiz.length} questions)</h2>
      <Questions list={week.quiz} update={(fn) => update((w) => fn(w.quiz))} />
    </>
  );
}

function Questions({ list, update }: { list: RootsQuestion[]; update: (fn: (l: RootsQuestion[]) => void) => void }) {
  return (
    <>
      {list.map((q, i) => (
        <div key={i} className="card form" style={{ marginBottom: 10 }}>
          <label className="field"><span className="field-label">Question {i + 1}</span>
            <input value={q.q} onChange={(e) => update((l) => { l[i].q = e.target.value; })} /></label>
          <div className="grid2">
            {[0, 1, 2, 3].map((k) => (
              <label key={k} className="field">
                <span className="field-label">
                  <input type="radio" name={`ans-${i}-${list.length}`} checked={q.answer === k} onChange={() => update((l) => { l[i].answer = k; })} /> Answer {"ABCD"[k]} {q.answer === k && <b style={{ color: "var(--ok)" }}>· correct</b>}
                </span>
                <input value={q.options[k] || ""} onChange={(e) => update((l) => { const o = [...l[i].options]; while (o.length < 4) o.push(""); o[k] = e.target.value; l[i].options = o; })} />
              </label>
            ))}
          </div>
          <div className="actions">
            <button className="btn" disabled={i === 0} onClick={() => update((l) => { const [x] = l.splice(i, 1); l.splice(i - 1, 0, x); })}>Move up</button>
            <button className="btn" onClick={() => update((l) => { l.splice(i, 1); })}>Delete question</button>
          </div>
        </div>
      ))}
      <button className="btn" onClick={() => update((l) => { l.push({ q: "", options: ["", "", "", ""], answer: 0 }); })}>+ Add question</button>
    </>
  );
}

function Schedule({ course, set }: { course: RootsCourse; set: (fn: (c: RootsCourse) => void) => void }) {
  const sched = course.schedule || {};
  const unlock = course.unlock || {};
  return (
    <>
      <p className="muted">
        Times are Lagos time. A weekly class repeats every week; each member attends the first one after their week opens.
        Set a date instead to hold that week&apos;s class once for everyone (a cohort). Members can join from 15 minutes before
        the start, and joining from the app marks their attendance.
      </p>
      <div className="card form">
        <label className="field"><span className="field-label">Default class link (Google Meet / Zoom)</span>
          <input value={course.classLink || ""} placeholder="Blank = the morning prayer Meet link" onChange={(e) => set((c) => { c.classLink = e.target.value.trim(); })} /></label>
      </div>
      {course.weeks.map((w) => {
        const s: RootsClass = { weekday: 6, time: "17:00", minutes: 60, date: "", link: "", ...(sched[w.id] as Partial<RootsClass> | undefined) };
        const put = <K extends keyof RootsClass>(k: K, v: RootsClass[K]) => set((c) => { c.schedule = { ...(c.schedule || {}) }; c.schedule[w.id] = { ...s, [k]: v }; });
        const deps = unlock[w.id] || [];
        return (
          <div key={w.id} className="card form" style={{ marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Week {w.n} · {w.title}</h3>
            <div className="grid3">
              <label className="field"><span className="field-label">Repeats</span>
                <select value={s.date ? "date" : "weekly"} onChange={(e) => put("date", e.target.value === "date" ? new Date().toISOString().slice(0, 10) : "")}>
                  <option value="weekly">Every week</option><option value="date">On one date</option>
                </select></label>
              {s.date ? (
                <label className="field"><span className="field-label">Date</span><input type="date" value={s.date} onChange={(e) => put("date", e.target.value)} /></label>
              ) : (
                <label className="field"><span className="field-label">Day</span>
                  <select value={s.weekday} onChange={(e) => put("weekday", Number(e.target.value))}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label>
              )}
              <label className="field"><span className="field-label">Start time</span><input type="time" value={s.time} onChange={(e) => put("time", e.target.value)} /></label>
              <label className="field"><span className="field-label">Length (minutes)</span><input type="number" min="15" max="240" value={s.minutes} onChange={(e) => put("minutes", Number(e.target.value) || 60)} /></label>
              <label className="field" style={{ gridColumn: "span 2" }}><span className="field-label">Link for this week (optional)</span>
                <input value={s.link} placeholder="Blank = default class link" onChange={(e) => put("link", e.target.value.trim())} /></label>
            </div>
            <div className="field"><span className="field-label">Opens only after these classes have taken place</span>
              <div className="inline">
                {course.weeks.filter((x) => x.n < w.n).map((x) => (
                  <label key={x.id} className="check">
                    <input type="checkbox" checked={deps.includes(x.id)} onChange={(e) => set((c) => {
                      const cur = new Set((c.unlock || {})[w.id] || []);
                      if (e.target.checked) cur.add(x.id); else cur.delete(x.id);
                      c.unlock = { ...(c.unlock || {}), [w.id]: [...cur] };
                    })} /> Week {x.n}
                  </label>
                ))}
                {w.n === 1 && <span className="muted small">Week 1 opens when a member starts Roots 101.</span>}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

function Certificates({ show }: { show: Show }) {
  const [rows, setRows] = useState<Certificate[] | null>(null);
  const load = async () => {
    const r = await listCertificates();
    if (r.ok) setRows(r.rows);
    else { setRows([]); show(r.error, "error"); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  if (!rows) return <p className="muted">Loading…</p>;
  const toggle = async (c: Certificate) => {
    const r = await setCertificateConfirmed(c.id, !c.confirmed);
    if (r.ok) load(); else show(r.error, "error");
  };
  return (
    <>
      <p className="muted">
        Members&apos; certificates appear here when they graduate. Check their quizzes and class attendance, then confirm.
        The QR code on a certificate shows “Confirmed” only after you confirm it. Print confirmed certificates for Certificate Sunday.
      </p>
      <div className="rows">
        {!rows.length && <div className="row-empty">No certificates yet.</div>}
        {rows.map((r) => (
          <div key={r.id} className="row">
            <div className="row-main">
              <div className="row-title">{r.name}</div>
              <div className="muted small">{r.number} · Roots {r.course} · {r.issuedAt ? new Date(r.issuedAt).toLocaleDateString() : ""}</div>
            </div>
            {r.confirmed ? <span className="pill live">Confirmed</span> : <span className="pill">Waiting</span>}
            <button className="btn" onClick={() => toggle(r)}>{r.confirmed ? "Undo" : "Confirm"}</button>
          </div>
        ))}
      </div>
    </>
  );
}
