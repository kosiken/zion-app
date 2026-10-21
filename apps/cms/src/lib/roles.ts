export const ROLES = ["owner", "editor"] as const;
export type Role = (typeof ROLES)[number];

/** Reads the CMS role from verified token/cookie claims (custom claim `role`). */
export function roleFromClaims(claims: { [key: string]: unknown }): Role | null {
  return claims.role === "owner" || claims.role === "editor" ? claims.role : null;
}
