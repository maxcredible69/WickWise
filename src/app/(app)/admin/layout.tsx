import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getAdmin } from "@/lib/admin";

// Always rendered per request and re-checked on the server, whatever the middleware or the sidebar did.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (!(await getAdmin())) notFound();
  return <>{children}</>;
}
