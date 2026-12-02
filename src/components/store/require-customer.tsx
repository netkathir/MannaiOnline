"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/components/store/auth-context";
import { Skeleton } from "@/components/ui/skeleton";

/** Redirects guests to the sign-in page, then back here after login. */
export function RequireCustomer({ children }: { children: ReactNode }) {
  const { customer, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (ready && !customer) router.replace(`/store/login?next=${encodeURIComponent(pathname)}`);
  }, [ready, customer, router, pathname]);

  if (!ready || !customer) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10" role="status" aria-label="Loading">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  return <>{children}</>;
}
