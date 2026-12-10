"use client";
// Sidebar layout from the original Zion Admin, with Next.js routes instead of #hash pages.
// Also waits for the browser Firebase session, since content pages talk to Firestore directly.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "@/components/Brand";
import { logOut, watchAuth } from "@/lib/firebase-client";

export const NAV = [
  { href: "/", label: "Overview", icon: "◎" },
  { href: "/devotionals", label: "Dear Christlike", icon: "✦", hint: "Daily" },
  { href: "/updates", label: "Weekly updates", icon: "✉", hint: "Weekly" },
  { href: "/sermons", label: "Sermons", icon: "▶", hint: "Weekly" },
  { href: "/events", label: "Events", icon: "◆" },
  { href: "/verses", label: "Scripture bank", icon: "❝" },
  { href: "/roots", label: "Roots Academy", icon: "✿" },
  { href: "/bible", label: "Bible translations", icon: "✚" },
  { href: "/community", label: "Your Tribe", icon: "♥" },
  { href: "/trivia", label: "Trivia", icon: "?" },
  { href: "/leaderboard", label: "Leaderboard", icon: "★" },
  { href: "/settings", label: "App settings", icon: "⚙" },
  { href: "/admins", label: "Admins", icon: "☰" },
] as const;

export function Shell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  // undefined = still restoring the browser session.
  const [clientReady, setClientReady] = useState<boolean | undefined>(undefined);

  useEffect(() => watchAuth((u) => setClientReady(!!u && (u.email ?? "").toLowerCase() === email.toLowerCase())), [email]);
  useEffect(() => setMenuOpen(false), [pathname]);

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <div className="shell">
      <aside className={`side ${menuOpen ? "open" : ""}`}>
        <Brand />
        <nav>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`nav ${active(n.href) ? "active" : ""}`}>
              <span className="nav-icon">{n.icon}</span>
              <span className="nav-label">{n.label}</span>
              {"hint" in n && <span className="nav-hint">{n.hint}</span>}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <div className="muted small">{email}</div>
          <button className="link" onClick={logOut}>Sign out</button>
        </div>
      </aside>
      <main className="main">
        <button className="menu-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">☰</button>
        {clientReady === undefined ? (
          <p className="muted">Loading…</p>
        ) : clientReady ? (
          children
        ) : (
          <div className="card auth">
            <h1>Sign in again</h1>
            <p className="muted">Your browser session has ended. Sign in again to keep editing.</p>
            <button className="btn gold" onClick={logOut}>Sign in</button>
          </div>
        )}
      </main>
    </div>
  );
}
