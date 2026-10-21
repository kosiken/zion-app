import { getAuth, onAuthStateChanged, type User } from "@react-native-firebase/auth";

// On launch Firebase restores the saved session asynchronously, so `currentUser` can be
// null for a moment even when someone is signed in. Wait for the first auth event.
// Only imported by the .native lib files (web: current-user.web.ts).
let restored: Promise<void> | null = null;

export async function currentUser(): Promise<User | null> {
  restored ??= new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(getAuth(), () => {
      unsubscribe();
      resolve();
    });
  });
  await restored;
  return getAuth().currentUser;
}
