import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AuthProvider } from "@/components/store/auth-context";
import { CartProvider } from "@/components/store/cart-context";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";

/**
 * Public customer storefront. It lives outside the `(dashboard)` and `(auth)`
 * groups, so it never requires an admin session; `/store` is listed in
 * `PUBLIC_ROUTES` so the proxy does not redirect visitors to the admin sign-in.
 * Fonts and the CSP nonce come from the root layout.
 */
export const metadata: Metadata = {
  title: { absolute: "MannaiOnline Home Appliances & Furniture" },
  description: "Shop refrigerators, washing machines, TVs, ACs, kitchen appliances, sofas, beds, wardrobes and more from MannaiOnline Home Appliances & Furniture.",
  // The root layout marks the admin console noindex; the storefront is public.
  robots: { index: true, follow: true },
};

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="store flex min-h-dvh flex-col">
      <AuthProvider>
        <CartProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </AuthProvider>
    </div>
  );
}
