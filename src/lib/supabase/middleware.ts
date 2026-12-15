import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAllowedAdminEmail } from "@/lib/admin-email";

const PROTECTED = ["/welcome", "/security", "/dashboard", "/analyze", "/history", "/journal", "/calculator", "/billing", "/settings", "/profile", "/admin"];
const GUEST_ONLY = ["/login", "/signup", "/forgot-password"];

/** Refreshes the Supabase session cookie on every request and guards the app routes. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all) => {
        all.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        all.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getUser() validates the token with Supabase; never trust getSession() on the server.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const is = (list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

  const adminPage = path === "/admin" || path.startsWith("/admin/");
  const adminApi = path.startsWith("/api/admin/");

  // One profile read for the admin check and the suspension check below.
  let profile: { is_admin: boolean; suspended: boolean } | null = null;
  if (user && (is(PROTECTED) || path.startsWith("/api/"))) {
    const { data } = await supabase.from("profiles").select("is_admin,suspended").eq("id", user.id).maybeSingle();
    profile = data;
  }

  // A suspended user's open session ends here: the cookies are cleared and pages go to /suspended, API calls get a 403.
  // (Suspending also bans the user at Supabase, so the session cannot be refreshed or restarted.)
  if (user && profile?.suspended) {
    await supabase.auth.signOut({ scope: "local" });
    const out = adminApi
      ? new NextResponse(JSON.stringify({ error: "not_found" }), { status: 404, headers: { "content-type": "application/json", "cache-control": "no-store" } })
      : path.startsWith("/api/")
        ? new NextResponse(JSON.stringify({ error: "suspended" }), { status: 403, headers: { "content-type": "application/json", "cache-control": "no-store" } })
        : NextResponse.redirect(new URL("/suspended", request.url));
    response.cookies.getAll().forEach((c) => out.cookies.set(c));
    return out;
  }

  // Admin area: first lock. Signed-out visitors go to the login, everyone who is not an admin gets a plain 404 (the area does not confirm that it exists).
  // The pages and API routes check again on the server (src/lib/admin.ts), this is only the outer wall.
  if (adminPage || adminApi) {
    const allowed = !!user && isAllowedAdminEmail(user.email) && !!profile?.is_admin;
    if (!allowed) {
      if (!user && adminPage) {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        url.search = "";
        return NextResponse.redirect(url);
      }
      if (adminApi) return new NextResponse(JSON.stringify({ error: "not_found" }), { status: 404, headers: { "content-type": "application/json", "cache-control": "no-store" } });
      return NextResponse.rewrite(new URL("/_admin-not-found", request.url), { status: 404 });
    }
    // With ADMIN_REQUIRE_MFA a verified admin who has not passed the second factor yet goes to the security page for it.
    if (adminPage && process.env.ADMIN_REQUIRE_MFA === "true") {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel !== "aal2") {
        const url = request.nextUrl.clone();
        url.pathname = "/security";
        url.search = "?next=/admin";
        return NextResponse.redirect(url);
      }
    }
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  if (!user && is(PROTECTED)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (user && is(GUEST_ONLY)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}
