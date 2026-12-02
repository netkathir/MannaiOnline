// DISABLED: legacy database-backed /admin console, commented out. Work continues in /admin-ui only.
// The original code is preserved below as comments; the stub export at the bottom keeps the route compiling.

// import { redirect } from "next/navigation";
//
// import { ROUTES } from "@/constants/routes";
//
// /** General Settings is not part of the admin nav — send callers to Settings. */
// export default function GeneralSettingsPage() {
//   redirect(ROUTES.SETTINGS);
// }

export default function DisabledAdminPage() {
  return null;
}
