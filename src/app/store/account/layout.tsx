"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { RequireCustomer } from "@/components/store/require-customer";

const LINKS = [
  { href: "/store/account", label: "Profile" },
  { href: "/store/account/orders", label: "My orders" },
  { href: "/store/account/addresses", label: "Addresses" },
  { href: "/store/account/notifications", label: "Notifications" },
  { href: "/store/account/support", label: "Customer Service" },
];

export default function AccountLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <RequireCustomer>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-[13rem_1fr] print:block print:max-w-none print:p-0">
        <nav
          aria-label="Account"
          className="flex gap-1 overflow-x-auto md:flex-col print:hidden"
        >
          {LINKS.map((l) => {
            const active =
              l.href === "/store/account"
                ? pathname === l.href
                : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium ${active ? "bg-primary-soft text-primary-dark" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </RequireCustomer>
  );
}
