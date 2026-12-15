// Security checks for the admin area, the account flags and the rate limiter, against the dev project.
// Usage:   node --env-file=.env.local scripts/test-admin-security.mjs
// Needs:   the dev server running (BASE_URL, default http://localhost:3000) for the HTTP checks; the database checks run without it.
// Creates throwaway users (ww-test-*@example.com) and deletes them again at the end. Dev project only: never point
// .env.local at production when running it.
// Leaves at most one `harness_probe` row in admin_audit_log (the log is append only, so it cannot be removed).
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { randomUUID } from "node:crypto";

const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE } = process.env;
if (!URL_ || !ANON || !SERVICE) {
  console.error("Missing Supabase environment. Run with: node --env-file=.env.local scripts/test-admin-security.mjs");
  process.exit(1);
}
const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(URL_, SERVICE, opts);
const anon = () => createClient(URL_, ANON, opts);

let passed = 0;
let failed = 0;
const skipped = [];
function check(name, ok, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "  ok  " : " FAIL "} ${name}${!ok && detail ? ` (${detail})` : ""}`);
}
const skip = (name, why) => {
  skipped.push(name);
  console.log(` skip  ${name} (${why})`);
};

const run = randomUUID().slice(0, 8);
const created = [];
async function makeUser(label) {
  const email = `ww-test-${label}-${run}@example.com`;
  const { data, error } = await service.auth.admin.createUser({ email, email_confirm: true, password: randomUUID() });
  if (error) throw error;
  created.push(data.user.id);
  return { id: data.user.id, email };
}

/** A real signed-in session as the cookies Next.js expects, without a password (a magic-link token is exchanged directly). */
async function sessionCookies(email) {
  const { data, error } = await service.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  let jar = [];
  const ssr = createServerClient(URL_, ANON, { cookies: { getAll: () => jar, setAll: (all) => (jar = all.map(({ name, value }) => ({ name, value }))) } });
  const { error: verifyError } = await ssr.auth.verifyOtp({ type: "magiclink", token_hash: data.properties.hashed_token });
  if (verifyError) throw verifyError;
  return jar.map((c) => `${c.name}=${encodeURIComponent(c.value)}`).join("; ");
}
async function signedInClient(email) {
  const { data } = await service.auth.admin.generateLink({ type: "magiclink", email });
  const client = anon();
  const { error } = await client.auth.verifyOtp({ type: "magiclink", token_hash: data.properties.hashed_token });
  if (error) throw error;
  return client;
}
const http = (path, init = {}) => fetch(BASE + path, { redirect: "manual", ...init });

try {
  const alice = await makeUser("alice");
  const bob = await makeUser("bob");
  const root = await makeUser("root"); // gets is_admin but is not on ADMIN_EMAILS

  // ------------------------------------------------------------ database rights
  console.log("\nDatabase rights");
  const aliceDb = await signedInClient(alice.email);
  const anonDb = anon();

  const rpcAnon = await anonDb.rpc("admin_user_rows");
  check("anonymous visitor cannot call admin_user_rows", !!rpcAnon.error);
  const rpcUser = await aliceDb.rpc("admin_user_rows");
  check("signed-in user cannot call admin_user_rows", !!rpcUser.error);
  const rlUser = await aliceDb.rpc("hit_rate_limit", { p_key: "x", p_window_seconds: 60, p_max: 1 });
  check("signed-in user cannot call hit_rate_limit", !!rlUser.error);
  const reserveUser = await aliceDb.rpc("reserve_analysis", { p_user: alice.id, p_period_start: new Date().toISOString(), p_monthly: 100, p_cooldown_seconds: 0, p_max_errors_per_hour: 10 });
  check("signed-in user cannot call reserve_analysis", !!reserveUser.error);

  const others = await aliceDb.from("profiles").select("id");
  check("user sees only their own profile", !others.error && others.data.length === 1 && others.data[0].id === alice.id, JSON.stringify(others.data?.length));
  const selfAdmin = await aliceDb.from("profiles").update({ is_admin: true }).eq("id", alice.id);
  const { data: aliceRow } = await service.from("profiles").select("is_admin,suspended").eq("id", alice.id).single();
  check("user cannot make themselves admin", !!selfAdmin.error && aliceRow.is_admin === false);
  const selfUnsuspend = await aliceDb.from("profiles").update({ suspended: true }).eq("id", alice.id);
  const { data: aliceRow2 } = await service.from("profiles").select("suspended").eq("id", alice.id).single();
  check("user cannot change their own suspended flag", !!selfUnsuspend.error && aliceRow2.suspended === false);
  const otherUpdate = await aliceDb.from("profiles").update({ name: "pwned" }).eq("id", bob.id).select();
  check("user cannot edit another user's profile", !otherUpdate.error && otherUpdate.data.length === 0);

  const logRead = await aliceDb.from("admin_audit_log").select("id").limit(1);
  const logWrite = await aliceDb.from("admin_audit_log").insert({ admin_email: "x", action: "x" });
  check("user cannot read or write the audit log", !!logRead.error && !!logWrite.error);
  const rateRead = await aliceDb.from("rate_limits").select("key").limit(1);
  check("user cannot read the rate limit table", !!rateRead.error || rateRead.data.length === 0);

  // ------------------------------------------------------------ audit log is append only
  console.log("\nAudit log");
  let { data: row } = await service.from("admin_audit_log").select("id").order("id", { ascending: false }).limit(1).maybeSingle();
  if (!row) {
    await service.from("admin_audit_log").insert({ admin_email: "test-harness", action: "harness_probe" });
    ({ data: row } = await service.from("admin_audit_log").select("id").order("id", { ascending: false }).limit(1).single());
  }
  const upd = await service.from("admin_audit_log").update({ action: "tampered" }).eq("id", row.id);
  check("audit log rows cannot be updated, even by the service role", !!upd.error);
  const del = await service.from("admin_audit_log").delete().eq("id", row.id);
  check("audit log rows cannot be deleted, even by the service role", !!del.error);
  const { data: still } = await service.from("admin_audit_log").select("action").eq("id", row.id).single();
  check("audit log row is unchanged", !!still && still.action !== "tampered");

  // ------------------------------------------------------------ rate limiter
  console.log("\nRate limiter");
  const key = `harness:${run}`;
  const results = [];
  for (let i = 0; i < 5; i++) results.push((await service.rpc("hit_rate_limit", { p_key: key, p_window_seconds: 3600, p_max: 3 })).data);
  check("allows up to the limit, then refuses", results.join() === "true,true,true,false,false", results.join());
  const other = await service.rpc("hit_rate_limit", { p_key: `${key}:other`, p_window_seconds: 3600, p_max: 3 });
  check("another key has its own counter", other.data === true);
  await service.from("rate_limits").delete().like("key", `harness:${run}%`);

  // ------------------------------------------------------------ who gets into the admin area (HTTP)
  console.log("\nAdmin access over HTTP");
  const up = await http("/login").then((r) => r.status < 500, () => false);
  if (!up) {
    skip("HTTP checks", `no server at ${BASE}`);
  } else {
    await service.from("profiles").update({ is_admin: true }).eq("id", root.id);
    const aliceCookie = await sessionCookies(alice.email);
    const rootCookie = await sessionCookies(root.email);
    const adminApis = ["/api/admin/users", "/api/admin/audit"];

    for (const p of adminApis) check(`signed out: ${p} is 404`, (await http(p)).status === 404);
    const outPage = await http("/admin");
    check("signed out: /admin goes to the login", outPage.status >= 300 && outPage.status < 400 && (outPage.headers.get("location") ?? "").includes("/login"));

    for (const p of adminApis) check(`normal user: ${p} is 404`, (await http(p, { headers: { cookie: aliceCookie } })).status === 404);
    check("normal user: /admin is 404", (await http("/admin", { headers: { cookie: aliceCookie } })).status === 404);

    const listed = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((s) => s.trim());
    if (listed.includes(root.email)) skip("is_admin without the e-mail list", "throwaway address is on ADMIN_EMAILS");
    else {
      for (const p of adminApis) check(`is_admin flag but not on ADMIN_EMAILS: ${p} is 404`, (await http(p, { headers: { cookie: rootCookie } })).status === 404);
    }

    const suspendUrl = `/api/admin/users/${bob.id}/suspend`;
    const post = (cookie, headers = {}) => http(suspendUrl, { method: "POST", headers: { cookie, "content-type": "application/json", ...headers }, body: JSON.stringify({ suspended: true }) });
    check("normal user cannot suspend anyone", (await post(aliceCookie, { origin: BASE })).status === 404);
    const { data: bobRow } = await service.from("profiles").select("suspended").eq("id", bob.id).single();
    check("target was not suspended", bobRow.suspended === false);
    skip("CSRF, suspend rules and rate limit as a real admin", "needs a session of an address on ADMIN_EMAILS, test these by hand once");

    // --------------------------------------------------------- a suspended user's open session
    console.log("\nSuspended user with an open session");
    const bobCookie = await sessionCookies(bob.email);
    const bobApiCookie = await sessionCookies(bob.email); // its own session: signing out a suspended user ends all of their sessions, so the API is checked first
    const before = await http("/dashboard", { headers: { cookie: bobCookie } });
    check("before: pages work", before.status === 200, String(before.status));
    await service.from("profiles").update({ suspended: true }).eq("id", bob.id);
    const api = await http("/api/analyze", { method: "POST", headers: { cookie: bobApiCookie, origin: BASE } });
    check("after: API calls get 403 suspended", api.status === 403);
    const page = await http("/dashboard", { headers: { cookie: bobCookie } });
    check("after: the page redirects to /suspended", page.status >= 300 && page.status < 400 && (page.headers.get("location") ?? "").includes("/suspended"), `${page.status} ${page.headers.get("location")}`);
    const info = await http("/suspended");
    check("the /suspended page needs no sign-in", info.status === 200);
    await service.from("profiles").update({ suspended: false }).eq("id", bob.id);
  }
} finally {
  for (const id of created) await service.auth.admin.deleteUser(id);
  console.log(`\n${passed} passed, ${failed} failed${skipped.length ? `, ${skipped.length} skipped` : ""}. Throwaway users removed.`);
  process.exitCode = failed ? 1 : 0;
}
