// DISABLED: legacy database-backed /admin console, commented out. Work continues in /admin-ui only.
// The original code is preserved below as comments; the stub export at the bottom keeps the route compiling.

// import { redirect } from "next/navigation";
//
// import { ROUTES } from "@/constants/routes";
//
// /** Company details live under Settings → Company Details. */
// export default function OrganizationRedirectPage() {
//   redirect(ROUTES.SETTINGS_COMPANY);
// }

export default function DisabledAdminPage() {
  return null;
}
