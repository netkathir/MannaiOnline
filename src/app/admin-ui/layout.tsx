import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminAuthProvider } from "@/components/admin/admin-auth";

/**
 * Phase 1 admin console (frontend-only, mock data). It is separate from the
 * database-backed `/admin` console so it runs with no PostgreSQL or session
 * secrets. Phase 2 replaces the mock services with the real API.
 */
export const metadata: Metadata = {
  title: { default: "Admin Console · MannaiOnline", template: "%s · MannaiOnline Admin" },
  robots: { index: false, follow: false },
};

export default function AdminUiLayout({ children }: { children: ReactNode }) {
  return <AdminAuthProvider>{children}</AdminAuthProvider>;
}
