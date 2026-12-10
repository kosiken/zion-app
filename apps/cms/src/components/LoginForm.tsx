"use client";
// Sign-in screens from the original Zion Admin: email + password, forgot password, and "not an admin yet".
import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import type { User } from "firebase/auth";
import { Brand } from "@/components/Brand";
import { auth, clientConfigured, createSession, logOut, resetPassword, signIn } from "@/lib/firebase-client";

export function LoginForm({ denied }: { denied: boolean }) {
  const [notAdmin, setNotAdmin] = useState<string | null>(null);

  // Arriving with ?denied=1 means the session is valid but the email was removed from `admins`.
  useEffect(() => {
    if (!denied || !clientConfigured) return;
    const unsub = auth().onAuthStateChanged((u) => {
      if (u) setNotAdmin(u.email ?? "");
    });
    return unsub;
  }, [denied]);

  if (!clientConfigured) return <NotConfigured />;
  if (notAdmin !== null) return <NotAdmin email={notAdmin} />;
  return <SignIn onNotAdmin={setNotAdmin} />;
}

async function enter(user: User): Promise<"ok" | "not_admin" | "error"> {
  const res = await createSession(user);
  if (res.ok) {
    window.location.assign("/");
    return "ok";
  }
  return res.error === "not_admin" ? "not_admin" : "error";
}

function SignIn({ onNotAdmin }: { onNotAdmin: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const { user } = await signIn(email, password);
      const result = await enter(user);
      if (result === "not_admin") onNotAdmin(user.email ?? email);
      if (result === "error") setMsg("Couldn't sign in. Check your connection and try again.");
      if (result === "ok") return; // navigating away
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : "";
      setMsg(
        /invalid-credential|wrong-password|user-not-found/.test(code)
          ? "That email and password don't match."
          : "Couldn't sign in. Check your connection and try again.",
      );
    }
    setBusy(false);
  };

  const reset = async () => {
    if (!email) return setMsg("Type your email first, then tap “Forgot password”.");
    try {
      await resetPassword(email);
      setMsg("Password reset email sent — check your inbox.");
    } catch {
      setMsg("Couldn't send the reset email. Check the address.");
    }
  };

  return (
    <form className="card auth" onSubmit={submit}>
      <Brand />
      <h1>Sign in</h1>
      <p className="muted">Post devotionals, updates, sermons and events to the Zion app.</p>
      <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
      <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
      {msg && <p className="notice">{msg}</p>}
      <button className="btn gold" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <button type="button" className="link" onClick={reset}>Forgot password</button>
    </form>
  );
}

function NotAdmin({ email }: { email: string }) {
  const [checking, setChecking] = useState(false);
  const recheck = async () => {
    setChecking(true);
    const user = auth().currentUser;
    if (user) await enter(user);
    setChecking(false);
  };
  return (
    <div className="card auth">
      <Brand />
      <h1>Not an admin yet</h1>
      <p className="muted">
        <b>{email}</b> is signed in, but it isn&apos;t on the admin list. Ask an existing admin to add this email
        under <b>Admins</b>, then sign in again.
      </p>
      <button className="btn gold" onClick={recheck} disabled={checking}>{checking ? "Checking…" : "Check again"}</button>
      <button className="btn" onClick={logOut}>Sign out</button>
    </div>
  );
}

function NotConfigured() {
  return (
    <div className="card auth">
      <Brand />
      <h1>Almost there</h1>
      <p className="muted">
        This dashboard isn&apos;t connected to Firebase yet. Copy <code>.env.example</code> to <code>.env.local</code>, fill in the
        Firebase web config, and restart.
      </p>
    </div>
  );
}
