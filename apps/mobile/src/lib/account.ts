import { API } from "../config";
import { clearUserStorage } from "./storage";
import { logOut } from "./auth";
import type { SignedInUser } from "./current-user";

// Permanently deletes the signed-in user's account and online data via the CMS API,
// then wipes their local data and signs out.
export async function deleteAccount(user: SignedInUser): Promise<void> {
  if (!API.baseUrl) throw new Error("Account service is not configured.");
  const token = await user.getIdToken();
  const res = await fetch(`${API.baseUrl}/api/account`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Server error (${res.status})`);
  await clearUserStorage(user.uid);
  await logOut().catch(() => {});
}
