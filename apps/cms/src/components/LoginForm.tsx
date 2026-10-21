"use client";
import { useState } from "react";
import { GoogleAuthProvider, signInWithPopup, signOut, type User } from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { clientAuth, clientConfigured } from "@/lib/firebase-client";

type SessionResult = { ok: true } | { ok: false; error: string; message?: string };

/** Posts the ID token to create the session cookie. */
async function createSession(user: User, forceRefresh: boolean): Promise<SessionResult> {
  const idToken = await user.getIdToken(forceRefresh);
  const res = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (res.ok) return { ok: true };
  const body = (await res.json().catch(() => ({}))) as { error?: unknown; message?: unknown };
  return {
    ok: false,
    error: typeof body.error === "string" ? body.error : "Sign-in failed.",
    message: typeof body.message === "string" ? body.message : undefined,
  };
}

function popupError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/popup-closed-by-user":
      case "auth/cancelled-popup-request":
        return "Sign-in was cancelled.";
      case "auth/popup-blocked":
        return "Your browser blocked the sign-in popup. Allow popups for this site and try again.";
      case "auth/unauthorized-domain":
        return "This domain is not authorised for sign-in. Add it under Firebase Authentication → Settings → Authorized domains.";
      case "auth/operation-not-allowed":
        return "Google sign-in is not enabled in Firebase Authentication.";
      case "auth/network-request-failed":
        return "Network error. Check your connection and try again.";
    }
  }
  return "Sign-in failed. Try again.";
}

export function LoginForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (!clientConfigured) {
    return <p className="text-sm text-danger">Set the NEXT_PUBLIC_FIREBASE_* values (see .env.example) to enable sign-in.</p>;
  }

  async function signIn() {
    setBusy(true);
    setMessage("");
    const auth = await clientAuth();
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      let credential;
      try {
        credential = await signInWithPopup(auth, provider);
      } catch (error) {
        setMessage(popupError(error));
        return;
      }
      let result = await createSession(credential.user, false);
      // First sign-in after an invite: the server just set the role claim; a refreshed token carries it.
      if (!result.ok && result.error === "refresh_token") result = await createSession(credential.user, true);
      if (result.ok) {
        await signOut(auth).catch(() => null);
        window.location.assign("/");
        return;
      }
      setMessage(
        result.error === "refresh_token"
          ? "Your access was granted but could not be confirmed. Sign in again."
          : (result.message ?? (result.error === "not_invited" ? "This account does not have CMS access. Ask an owner to invite you." : result.error)),
      );
    } catch {
      setMessage("Sign-in failed. Try again.");
    } finally {
      // The client SDK never keeps a session; the httpOnly cookie is the session.
      await signOut(auth).catch(() => null);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {message && <p className="text-sm text-danger" role="alert">{message}</p>}
      <button type="button" className="btn w-full" disabled={busy} onClick={signIn}>
        {busy ? "Signing in…" : "Sign in with Google"}
      </button>
    </div>
  );
}
