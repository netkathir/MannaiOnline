// DISABLED: legacy database-backed /admin console, commented out. Work continues in /admin-ui only.
// The original code is preserved below as comments; the stub export at the bottom keeps the route compiling.

// import { redirect } from "next/navigation";
//
// import { ROUTES } from "@/constants/routes";
//
// /** Security settings live under Settings → Security. */
// export default function SecurityRedirectPage() {
//   redirect(ROUTES.SETTINGS_SECURITY);
// }

export default function DisabledAdminPage() {
  return null;
}
