import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Sora } from "next/font/google";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import type { ReactNode } from "react";

import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/toaster";
import { publicEnv } from "@/config/public-env";
import {
  ACCENT_COOKIE_NAME,
  THEME_BOOTSTRAP_SCRIPT,
  THEME_COOKIE_NAME,
  accentStyle,
  parseAccent,
  parseTheme,
  serializeAccent,
} from "@/constants/theme";
import { CSP_NONCE_HEADER } from "@/lib/security-headers";

import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
  // Monospace is rare in the UI; do not preload it on every route.
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: publicEnv.NEXT_PUBLIC_APP_NAME,
    template: `%s · ${publicEnv.NEXT_PUBLIC_APP_NAME}`,
  },
  description: "MannaiOnline Home Appliances & Furniture: store and administration console.",
  // An internal business system should never appear in a search index.
  robots: { index: false, follow: false },
  icons: { icon: "/brand/mannai-online-mark.png", apple: "/brand/mannai-online-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Nonce-based CSP is issued per request in `src/proxy.ts`. Waiting for the
  // incoming request opts every page out of static rendering so Next can stamp
  // that nonce onto framework scripts.
  await connection();

  const nonce = (await headers()).get(CSP_NONCE_HEADER) ?? undefined;
  const cookieStore = await cookies();
  const theme = parseTheme(cookieStore.get(THEME_COOKIE_NAME)?.value);
  const accent = parseAccent(cookieStore.get(ACCENT_COOKIE_NAME)?.value);

  return (
    <html
      lang="en"
      className={`${theme === "dark" ? "dark" : ""} ${sora.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
      data-accent={serializeAccent(accent)}
      style={accentStyle(accent)}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground font-sans min-h-dvh antialiased">
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <Providers theme={theme} accent={accent}>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
