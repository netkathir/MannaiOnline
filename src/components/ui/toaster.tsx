"use client";

import type { CSSProperties } from "react";
import { Toaster as SonnerToaster } from "sonner";

import { useTheme } from "@/components/providers/theme-provider";

/**
 * Single toast host, mounted once in the root layout, so the admin console and the
 * storefront share it. Styles live under "App toasts" in globals.css. Timers pause
 * while the pointer is over the stack.
 */
export function Toaster() {
  const { theme } = useTheme();

  return (
    <SonnerToaster
      theme={theme}
      className="app-toaster"
      position="top-right"
      closeButton
      expand
      offset={16}
      mobileOffset={12}
      gap={10}
      // Sonner sets the width inline, so it can only be changed here.
      style={{ "--width": "340px" } as CSSProperties}
      visibleToasts={4}
      toastOptions={{
        unstyled: true,
        duration: 3500,
        classNames: {
          toast: "app-toast",
          title: "app-toast-title",
          description: "app-toast-description",
          icon: "app-toast-icon",
          closeButton: "app-toast-close",
          actionButton: "app-toast-action",
          cancelButton: "app-toast-cancel",
          success: "app-toast--success",
          error: "app-toast--error",
          warning: "app-toast--warning",
          info: "app-toast--info",
        },
      }}
    />
  );
}
