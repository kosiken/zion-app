import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "./firebase.web";

// Web twin of current-user.native.ts: wait for the first auth event (session restore).
let restored: Promise<void> | null = null;

export async function currentUser(): Promise<User | null> {
  if (!auth) return null;
  const a = auth;
  restored ??= new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(a, () => {
      unsubscribe();
      resolve();
    });
  });
  await restored;
  return a.currentUser;
}
