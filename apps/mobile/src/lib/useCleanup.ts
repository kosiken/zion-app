import { useEffect, useState } from "react";
import { claimUserData, clearUserData } from "./cleanup";
import type { FirebaseUser } from "./firebase";

/**
 * Keeps per-account local data in step with who is signed in:
 * - signed out → wipes the previous member's local data;
 * - signed in → wipes it first if it belongs to a different account.
 *
 * Returns the user once their local data is safe to read and sync (null when
 * signed out, undefined while auth is restoring or the cleanup is running).
 * Anything that reads or uploads local progress should wait for this, not `user`.
 */
export function useCleanup(
  user: FirebaseUser | null,
  initializing: boolean,
  /** Off in preview mode (no Firebase), where there are no accounts to separate. */
  enabled = true,
): FirebaseUser | null | undefined {
  const [ready, setReady] = useState<FirebaseUser | null | undefined>(undefined);
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (initializing) return;
    if (!enabled) {
      setReady(user);
      return;
    }
    let active = true;
    setReady(undefined);
    (async () => {
      if (user) await claimUserData(user.uid);
      else await clearUserData();
      if (active) setReady(user);
    })();
    return () => {
      active = false;
    };
    // Re-run only when the account changes, not on every user object refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, initializing, enabled]);

  return ready;
}
