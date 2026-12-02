export const ROUTES = {
  HOME: "/",

  LOGIN: "/admin/login",
  FORGOT_PASSWORD: "/admin/forgot-password",
  RESET_PASSWORD: "/admin/reset-password",
  VERIFY_TWO_FACTOR: "/admin/verify-2fa",
  /** Route handler: clears pending 2FA and redirects to login. */
  CANCEL_TWO_FACTOR: "/api/auth/cancel-2fa",

  /** Short alias: redirects to the dashboard, or to sign-in when there is no session. */
  ADMIN: "/admin",

  DASHBOARD: "/admin/dashboard",

  ADMINISTRATION: "/admin/administration",
  USERS: "/admin/administration/users",
  ROLES: "/admin/administration/roles",
  ROLE_PERMISSIONS: "/admin/administration/role-permissions",
  BRANCHES: "/admin/administration/branches",
  /** Compatibility redirect to Customers. Not a sidebar item. */
  ADMINISTRATION_CUSTOMERS: "/admin/administration/customers",

  CUSTOMER_MANAGEMENT: "/admin/customer-management",
  CUSTOMERS: "/admin/customer-management/customers",
  STOREFRONT_ACCOUNTS: "/admin/customer-management/storefront-accounts",

  /** Compatibility redirect to Branches. Not a sidebar item. */
  ENTITY: "/admin/administration/entity",
  /** Compatibility redirect to Company Details. Not a sidebar item. */
  ORGANIZATION: "/admin/administration/organization",

  SETTINGS: "/admin/settings",
  SETTINGS_GENERAL: "/admin/settings/general",
  SETTINGS_COMPANY: "/admin/settings/company",
  SETTINGS_SECURITY: "/admin/settings/security",
  SETTINGS_AUDIT_LOGS: "/admin/settings/audit-logs",

  PROFILE: "/admin/profile",
  CHANGE_PASSWORD: "/admin/profile/change-password",

  /** Public customer storefront. Its own demo sign-in is separate from the admin session. */
  STORE: "/store",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

/**
 * Top-level paths the admin console used before it moved under `/admin`.
 * `next.config.ts` redirects each of them, so bookmarks and the reset-password
 * links in emails that were already sent keep working.
 */
export const LEGACY_ADMIN_PATHS: readonly string[] = [
  "/dashboard",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/verify-2fa",
  "/administration",
  "/customer-management",
  "/settings",
  "/profile",
  "/security",
  "/entity",
];

/** Where an authenticated user lands after login. */
export const DEFAULT_AUTHENTICATED_ROUTE = ROUTES.DASHBOARD;

/** Routes reachable without a session. */
export const PUBLIC_ROUTES: readonly string[] = [
  /** Serves the customer storefront (rewritten to `/store` in `next.config.ts`). */
  ROUTES.HOME,
  ROUTES.LOGIN,
  ROUTES.FORGOT_PASSWORD,
  ROUTES.RESET_PASSWORD,
  ROUTES.VERIFY_TWO_FACTOR,
  ROUTES.STORE,
  /** Phase 1 mock admin console (browser-only demo login, no server session). */
  "/admin-ui",
];

/**
 * Breadcrumb labels keyed by path segment. Segments absent from this map fall
 * back to a title-cased version of the segment itself.
 */
export const SEGMENT_LABELS: Readonly<Record<string, string>> = {
  dashboard: "Dashboard",
  administration: "Administration",
  users: "Users",
  roles: "Roles",
  "role-permissions": "Role Permissions",
  branches: "Branches",
  "customer-management": "Customer Management",
  customers: "Customers",
  "storefront-accounts": "Storefront Accounts",
  entity: "Entity",
  organization: "Organization",
  settings: "Settings",
  general: "General Settings",
  company: "Company Details",
  security: "Security",
  "audit-logs": "Audit Logs",
  profile: "Profile",
  "change-password": "Change Password",
  store: "Store",
  new: "New",
  edit: "Edit",
};
