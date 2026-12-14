import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAllowedAdminEmail } from "@/lib/admin-email";

const PROTECTED = ["/dashboard", "/analyze", "/history", "/journal", "/calculator", "/billing", "/settings", "/profile", "/admin"];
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

  // Admin area: first lock. Signed-out visitors go to the login, everyone who is not an admin gets a plain 404 (the area does not confirm that it exists).
  // The pages and API routes check again on the server (src/lib/admin.ts), this is only the outer wall.
  const adminPage = path === "/admin" || path.startsWith("/admin/");
  const adminApi = path.startsWith("/api/admin/");
  if (adminPage || adminApi) {
    let allowed = false;
    if (user && isAllowedAdminEmail(user.email)) {
      const { data: profile } = await supabase.from("profiles").select("is_admin,suspended").eq("id", user.id).maybeSingle();
      allowed = !!profile?.is_admin && !profile.suspended;
    }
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
