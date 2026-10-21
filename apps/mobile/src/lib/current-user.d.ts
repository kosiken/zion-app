// Shared signature for the platform-split current-user.native.ts / current-user.web.ts.
// Only the fields the lib files use; both SDKs' User types satisfy it.
export interface SignedInUser {
  uid: string;
  getIdToken(): Promise<string>;
}
export declare function currentUser(): Promise<SignedInUser | null>;
