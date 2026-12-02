/**
 * Frontend-only development mode.
 *
 * The database-backed admin (`/admin`) needs DATABASE_URL, AUTH_SECRET and
 * AUTH_URL, and validates them when its server modules load (`src/config/env.ts`).
 * That validation is correct for production and is left untouched.
 *
 * While the backend is not wired up, the app runs in frontend-only mode: the
 * mock admin console (`/admin-ui`) and the storefront (`/store`) are served, and
 * the database-backed `/admin` routes are redirected to their mock equivalents
 * *before* any server-only module is imported. Nothing here imports `env.ts`,
 * so it is safe for the Edge proxy.
 *
 * Mode selection:
 *   FRONTEND_ONLY=true   force frontend-only
 *   FRONTEND_ONLY=false  force the real backend (env validation applies)
 *   unset                frontend-only whenever no database URL is configured
 */
export function isFrontendOnly(env: NodeJS.Dict<string> = process.env): boolean {
  const flag = env.FRONTEND_ONLY?.trim().toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return !(env.DATABASE_URL?.trim() || env.POSTGRES_PRISMA_URL?.trim() || env.POSTGRES_URL?.trim());
}

/** Maps a database-backed `/admin/...` path to the mock admin console. */
export function mockAdminPath(pathname: string): string | null {
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) return null;
  const rest = pathname.slice("/admin".length).replace(/\/$/, "");
  if (rest === "" || rest === "/dashboard") return "/admin-ui/dashboard";
  if (rest === "/login") return "/admin-ui/login";
  if (rest === "/forgot-password") return "/admin-ui/forgot-password";
  if (rest.startsWith("/administration/users")) return "/admin-ui/administration/users";
  if (rest.startsWith("/administration/roles")) return "/admin-ui/administration/roles";
  if (rest.startsWith("/customer-management")) return "/admin-ui/customers";
  if (rest.startsWith("/settings")) return "/admin-ui/administration/global-parameters";
  return "/admin-ui/dashboard";
}
