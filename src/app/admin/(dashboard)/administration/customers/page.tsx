// DISABLED: legacy database-backed /admin console, commented out. Work continues in /admin-ui only.
// The original code is preserved below as comments; the stub export at the bottom keeps the route compiling.

// import { redirect } from "next/navigation";
//
// import { ROUTES } from "@/constants/routes";
//
// /** Customers moved under Customer Management. Keep the old path from bookmarking a 404. */
// export default function AdministrationCustomersRedirectPage() {
//   redirect(ROUTES.CUSTOMERS);
// }

export default function DisabledAdminPage() {
  return null;
}
