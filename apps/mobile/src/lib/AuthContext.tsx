// The app session: who is signed in and where they are in the sign-in flow.
//
// Everything that happens between "Firebase says someone signed in" and "show
// them the app" runs here, in order:
//   1. Firebase restores/changes the auth user.
//   2. useCleanup wipes a previous account's local data (see cleanup.ts).
//   3. syncProfileOnAuth reads/creates users/{uid} and reports whether
//      onboarding is finished (users/{uid}.onboardedAt).
//   4. Background sync for the account (journal, push token).
// Screens read `status` and call the actions below; app/_layout.tsx only maps
// `status` to a route.
import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { observeAuth, isFirebaseConfigured, signOut as authSignOut } from "./auth";
import type { FirebaseUser } from "./firebase";
import { completeOnboarding as saveOnboarding, syncProfileOnAuth, type CompleteOnboardingInput } from "./profile";
import { useCleanup } from "./useCleanup";
import { screenshotMode } from "./screenshots";
import { getJSON, KEYS } from "./storage";
import { syncJournal } from "./journal";
import { registerPushToken } from "./community";

export type SessionStatus =
  /** Restoring the session, cleaning up, or reading the profile. Keep the splash up. */
  | "loading"
  /** Release build without Firebase credentials. */
  | "unconfigured"
  | "signed-out"
  | "needs-onboarding"
  | "ready";

export interface AuthContextValue {
  status: SessionStatus;
  /** The signed-in Firebase user (null when signed out). */
  user: FirebaseUser | null;
  configured: boolean;
  /** Saves the onboarding answers and moves the session to "ready". */
  completeOnboarding: (input: CompleteOnboardingInput) => Promise<void>;
  /** Signs out; local data is cleared by the cleanup step. */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  status: "loading",
  user: null,
  configured: false,
  completeOnboarding: async () => {},
  signOut: async () => {},
});

const PROFILE_TIMEOUT_MS = 8_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}

// Development builds without Firebase credentials run on-device only (preview mode).
const PREVIEW = (!isFirebaseConfigured() && __DEV__) || screenshotMode;

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [initializing, setInitializing] = useState(true);
  // Onboarding state for `dataUser`; null while it's being checked.
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [checkedUid, setCheckedUid] = useState<string | null | undefined>(undefined);

  useEffect(
    () =>
      observeAuth((u) => {
        setAuthUser(u || null);
        setInitializing(false);
      }),
    [],
  );

  // The user once any previous account's local data has been wiped.
  const dataUser = useCleanup(authUser, initializing, !PREVIEW);

  useEffect(() => {
    if (dataUser === undefined) return;
    let active = true;
    const uid = dataUser?.uid ?? null;
    setOnboarded(null);
    (async () => {
      let done = false;
      if (PREVIEW) {
        done = !!(await getJSON<boolean>(KEYS.onboarded, false));
      } else if (dataUser) {
        try {
          // Don't let a slow or offline Firestore read hold the app on the splash.
          done = (await withTimeout(syncProfileOnAuth(dataUser), PROFILE_TIMEOUT_MS)).onboarded;
          syncJournal().catch(() => {});
          registerPushToken().catch(() => {});
        } catch {
          // Offline / permission issue: fall back to the local flag so a
          // returning member isn't forced through onboarding again.
          done = !!(await getJSON<boolean>(KEYS.onboarded, false));
        }
      }
      if (active) {
        setOnboarded(done);
        setCheckedUid(uid);
      }
    })();
    return () => {
      active = false;
    };
  }, [dataUser]);

  const status: SessionStatus = useMemo(() => {
    if (!configured && !PREVIEW) return "unconfigured";
    if (initializing || dataUser === undefined || onboarded === null) return "loading";
    // Every step must be about the same account, or we're mid-switch.
    const uid = authUser?.uid ?? null;
    if ((dataUser?.uid ?? null) !== uid || checkedUid !== uid) return "loading";
    if (PREVIEW) return onboarded ? "ready" : "needs-onboarding";
    if (!authUser) return "signed-out";
    return onboarded ? "ready" : "needs-onboarding";
  }, [configured, initializing, dataUser, onboarded, authUser, checkedUid]);

  const completeOnboarding = useCallback(async (input: CompleteOnboardingInput) => {
    await saveOnboarding(input);
    setOnboarded(true);
  }, []);

  const signOut = useCallback(() => authSignOut(), []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user: authUser, configured, completeOnboarding, signOut }),
    [status, authUser, configured, completeOnboarding, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
