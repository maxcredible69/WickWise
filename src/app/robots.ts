import type { MetadataRoute } from "next";

/** Keep the app and the admin area out of search engines. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/dashboard", "/analyze", "/history", "/journal", "/calculator", "/billing", "/settings", "/profile"] }] };
}
