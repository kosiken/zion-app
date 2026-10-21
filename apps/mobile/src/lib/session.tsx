import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { observeAuthState } from "./auth";
import { getJSON, setJSON, setStorageUser, KEYS } from "./storage";
import type { AuthUser, Session } from "../types";

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [onboarded, setOnboarded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let latest = 0;
    const unsubscribe = observeAuthState(async (nextUser: AuthUser | null) => {
      const request = ++latest;
      setStorageUser(nextUser?.uid);
      let nextOnboarded = false;
      if (nextUser) {
        nextOnboarded = await getJSON(KEYS.onboarded, false);
        if (!nextOnboarded && nextUser.displayName && active && request === latest) {
          await setJSON(KEYS.profile, { id: nextUser.uid, name: nextUser.displayName, photo: null });
          if (!active || request !== latest) return;
          await setJSON(KEYS.onboarded, true);
          nextOnboarded = true;
        }
      }
      if (active && request === latest) {
        setUser(nextUser);
        setOnboarded(nextOnboarded);
        setLoading(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <SessionContext.Provider value={{ user, onboarded, setOnboarded, loading }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used inside SessionProvider");
  return session;
}
