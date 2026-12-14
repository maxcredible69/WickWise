// Makes a user an admin, or removes the right. This is the only way to change it: there is no button for it.
// Usage: node --env-file=.env.local scripts/set-admin.mjs <email> [--remove]
// The e-mail must also be on the ADMIN_EMAILS list of the server environment, or the user still has no access.
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.toLowerCase();
const remove = process.argv.includes("--remove");
if (!email) {
  console.error("Usage: node --env-file=.env.local scripts/set-admin.mjs <email> [--remove]");
  process.exit(1);
}
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

let user = null;
for (let page = 1; !user && page < 50; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw error;
  user = data.users.find((u) => u.email?.toLowerCase() === email) ?? null;
  if (data.users.length < 200) break;
}
if (!user) {
  console.error("No user with that e-mail.");
  process.exit(1);
}
const { error } = await db.from("profiles").update({ is_admin: !remove }).eq("id", user.id);
if (error) throw error;
await db.from("admin_audit_log").insert({ admin_email: "cli", action: remove ? "revoke_admin" : "grant_admin", target_user_id: user.id, target_email: user.email });
console.log(`${user.email} is ${remove ? "no longer" : "now"} an admin.`);
