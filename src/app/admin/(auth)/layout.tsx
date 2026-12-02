// DISABLED: legacy database-backed /admin console, commented out. Work continues in /admin-ui only.
// The original code is preserved below as comments; the stub export at the bottom keeps the route compiling.

// import type { ReactNode } from "react";
//
// import { AuthShell } from "@/components/layout/auth-shell";
//
// export default function AuthLayout({ children }: { children: ReactNode }) {
//   return <AuthShell>{children}</AuthShell>;
// }

export default function DisabledAdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
