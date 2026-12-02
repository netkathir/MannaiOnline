import type { ReactNode } from "react";

import { AuthAtmosphere } from "@/components/layout/auth-atmosphere";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { publicEnv } from "@/config/public-env";

/**
 * Login-only auth frame: navy canvas and one clean card. Staff accounts are
 * created by an administrator — there is no sign-up column.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-stage relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      <AuthAtmosphere />

      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle className="text-white/80 hover:bg-white/10 hover:text-white" />
      </div>

      <div className="relative z-10 w-full max-w-[26rem]">
        <div className="bg-card text-card-foreground relative overflow-hidden rounded-2xl border border-white/10 px-8 py-9 shadow-[0_24px_48px_-24px_oklch(0.12_0.04_250/0.7)] sm:px-10 sm:py-10">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-primary"
            aria-hidden="true"
          />
          <div className="mb-7 text-center">
            <p className="font-display text-primary text-2xl font-semibold tracking-tight">
              {publicEnv.NEXT_PUBLIC_APP_NAME}
            </p>
            <p className="text-muted-foreground mt-1.5 text-xs font-medium tracking-wide uppercase">
              Control panel
            </p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
