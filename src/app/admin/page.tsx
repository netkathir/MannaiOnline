// DISABLED: legacy database-backed /admin console, commented out. Work continues in /admin-ui only.
// The original code is preserved below as comments; the stub export at the bottom keeps the route compiling.

// import { redirect } from "next/navigation";
//
// import { ROUTES } from "@/constants/routes";
//
// /**
//  * `/admin` is the address people type for the admin console. The proxy sends
//  * anonymous visitors to sign-in (and back here afterwards); signed-in users
//  * continue to the dashboard.
//  */
// export default function AdminAliasPage() {
//   redirect(ROUTES.DASHBOARD);
// }

export default function DisabledAdminPage() {
  return null;
}
