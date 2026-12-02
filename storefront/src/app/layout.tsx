import type { Metadata } from "next";
import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { getCurrentAccount } from "@/lib/current-account";

import "./globals.css";

export const metadata: Metadata = {
  title: "MannaiOnline Home Appliances & Furniture",
  description: "Home appliances and furniture from MannaiOnline Home Appliances.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const account = await getCurrentAccount();

  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-lg font-semibold">
              MannaiOnline Home Appliances
            </Link>
            <div className="flex items-center gap-4 text-sm">
              {account ? (
                <>
                  <Link href="/account">{account.name}</Link>
                  <LogoutButton />
                </>
              ) : (
                <>
                  <Link href="/login">Sign in</Link>
                  <Link
                    href="/register"
                    className="rounded-md bg-green-800 px-3 py-1.5 font-medium text-white"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
