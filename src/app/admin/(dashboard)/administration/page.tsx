// DISABLED: legacy database-backed /admin console, commented out. Work continues in /admin-ui only.
// The original code is preserved below as comments; the stub export at the bottom keeps the route compiling.

// import { redirect } from "next/navigation";
//
// import { firstAccessibleAdminHref } from "@/constants/navigation";
// import { ROUTES } from "@/constants/routes";
// import { permissionChecker } from "@/lib/authorization";
// import { loginHref } from "@/lib/login-href";
// import { getActorContext } from "@/lib/session";
//
// /** Administration is a navigation group, not a screen of its own. */
// export default async function AdministrationPage() {
//   const actor = await getActorContext();
//
//   if (!actor) {
//     redirect(loginHref(ROUTES.ADMINISTRATION));
//   }
//
//   redirect(firstAccessibleAdminHref(permissionChecker(actor)) ?? ROUTES.DASHBOARD);
// }

export default function DisabledAdminPage() {
  return null;
}
