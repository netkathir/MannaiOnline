"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

import { ADMIN_NAV, menuForPath } from "@/components/admin/admin-nav";
import { useCollection, useHydrated } from "@/hooks/use-collection";
import { usePersistedJson } from "@/hooks/use-persisted-json";
import { ADMIN_SESSION_KEY, COLLECTIONS } from "@/lib/frontend-services/collections";

/**
 * Simulated admin sign-in (frontend only). Nothing is verified on a server: the
 * built-in Super Admin and the Admin Users created in User Management are
 * checked against browser storage. Menu access is enforced in the UI only; a
 * real backend must repeat these checks.
 */

export interface AdminSession {
  name: string;
  email: string;
  role: string;
  remember: boolean;
}

interface AdminAuthValue {
  session: AdminSession | null;
  ready: boolean;
  signIn: (email: string, password: string, remember: boolean) => { ok: true } | { ok: false; error: string };
  signOut: () => void;
  /** Menu hrefs the signed-in user may open. */
  allowedMenus: string[];
  /** Whether the signed-in user may open this path. Paths outside any menu are allowed. */
  canAccess: (pathname: string) => boolean;
  /** First menu the user may open, used as the landing page after sign-in. */
  homeHref: string | null;
}

export const DEMO_ADMIN = { email: "admin@mannaionline.in", password: "Admin@123" };

const ALL_MENUS = ADMIN_NAV.flatMap((group) => group.items.map((item) => item.href));

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, update] = usePersistedJson<AdminSession | null>(ADMIN_SESSION_KEY, null);
  const { items: users } = useCollection(COLLECTIONS.adminUsers);
  const ready = useHydrated();

  const signIn = useCallback<AdminAuthValue["signIn"]>(
    (email, password, remember) => {
      const key = email.trim().toLowerCase();
      if (key === DEMO_ADMIN.email && password === DEMO_ADMIN.password) {
        update(() => ({ name: "Admin User", email: DEMO_ADMIN.email, role: "Super Admin", remember }));
        return { ok: true };
      }
      const user = users.find((u) => u.email.toLowerCase() === key && u.email.toLowerCase() !== DEMO_ADMIN.email);
      if (!user || !user.password || user.password !== password) {
        return { ok: false, error: "Invalid email or password." };
      }
      if (user.status !== "Active") return { ok: false, error: "This account is inactive." };
      if (!user.menuAccess || user.menuAccess.length === 0) {
        return { ok: false, error: "No menus are assigned to this account. Contact the Administrator." };
      }
      update(() => ({ name: user.name || user.email, email: user.email, role: "Admin User", remember }));
      return { ok: true };
    },
    [update, users],
  );
  const signOut = useCallback(() => update(() => null), [update]);

  const allowedMenus = useMemo(() => {
    if (!session) return [];
    if (session.email.toLowerCase() === DEMO_ADMIN.email) return ALL_MENUS;
    const user = users.find((u) => u.email.toLowerCase() === session.email.toLowerCase());
    // Permissions are read live, so an Administrator's edit applies immediately.
    return user?.status === "Active" ? (user.menuAccess ?? []).filter((href) => ALL_MENUS.includes(href)) : [];
  }, [session, users]);

  const canAccess = useCallback(
    (pathname: string) => {
      const menu = menuForPath(pathname);
      return menu ? allowedMenus.includes(menu.href) : true;
    },
    [allowedMenus],
  );

  const homeHref = useMemo(
    () => ALL_MENUS.find((href) => allowedMenus.includes(href)) ?? null,
    [allowedMenus],
  );

  const value = useMemo(
    () => ({ session, ready, signIn, signOut, allowedMenus, canAccess, homeHref }),
    [session, ready, signIn, signOut, allowedMenus, canAccess, homeHref],
  );
  return <AdminAuthContext value={value}>{children}</AdminAuthContext>;
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return ctx;
}
