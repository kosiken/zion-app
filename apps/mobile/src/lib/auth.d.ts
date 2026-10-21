// Shared signature for the platform-split auth.native.ts / auth.web.ts.
import type { UserCredential } from "@react-native-firebase/auth";
import type { AuthUser } from "../types";

export declare const authSupported: boolean;
export declare function observeAuthState(callback: (user: AuthUser | null) => void): () => void;
export declare function signUp(email: string, password: string): Promise<UserCredential>;
export declare function logIn(email: string, password: string): Promise<UserCredential>;
export declare function resetPassword(email: string): Promise<void>;
export declare function logOut(): Promise<void>;
export declare function setDisplayName(user: AuthUser, name: string): Promise<void>;
