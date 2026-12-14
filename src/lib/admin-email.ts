/**
 * Second lock for the admin area: the e-mail must be on the ADMIN_EMAILS list (comma separated, set in the server environment)
 * in addition to profiles.is_admin. With the list empty or unset, nobody is an admin (fail closed).
 * Plain function without server-only imports, because the middleware uses it too.
 */
export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}
