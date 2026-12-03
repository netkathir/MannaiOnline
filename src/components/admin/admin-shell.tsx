"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BellIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  LogOutIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from "lucide-react";

import {
  ADMIN_BASE,
  ADMIN_NAV,
  ADMIN_SEGMENT_LABELS,
} from "@/components/admin/admin-nav";
import { useAdminAuth } from "@/components/admin/admin-auth";
import { Pill } from "@/components/admin/kit";
import { BrandLogo } from "@/components/store/brand-logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useCollection } from "@/hooks/use-collection";
import { usePersistedJson } from "@/hooks/use-persisted-json";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { cn } from "@/lib/utils";

const COLLAPSE_KEY = "mannaionline.v1.admin-sidebar-collapsed";

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link
      href={`${ADMIN_BASE}/dashboard`}
      className={cn(
        "flex items-center px-4 py-4",
        collapsed && "justify-center px-2",
      )}
    >
      <BrandLogo size="small" compact={collapsed} className="shrink-0" />
    </Link>
  );
}

function NavList({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { allowedMenus } = useAdminAuth();
  return (
    <nav
      aria-label="Admin navigation"
      className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-2.5 pb-4"
    >
      {ADMIN_NAV.map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => !item.hiddenFromSidebar && allowedMenus.includes(item.href),
        ),
      }))
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <div key={group.label}>
            {!collapsed ? (
              <p className="text-sidebar-muted-foreground px-2.5 pb-1 text-[10px] font-semibold tracking-wider uppercase">
                {group.label}
              </p>
            ) : (
              <div className="border-sidebar-border mx-2 mb-1 border-t" />
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                        collapsed && "justify-center",
                        active
                          ? "bg-sidebar-active text-sidebar-active-foreground"
                          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                    >
                      <Icon className="size-[18px] shrink-0" />
                      {!collapsed ? (
                        <span className="truncate">{item.label}</span>
                      ) : (
                        <span className="sr-only">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
    </nav>
  );
}

function Breadcrumbs({ pathname }: { pathname: string }) {
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((seg, i) => ({
    href: `/${segments.slice(0, i + 1).join("/")}`,
    label:
      ADMIN_SEGMENT_LABELS[seg] ??
      (/^[A-Z]{2,4}-\d+$/.test(seg)
        ? seg
        : seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())),
  }));
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="text-muted-foreground flex items-center gap-1 text-xs">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          // "Administration" has no index page of its own, so it is plain text.
          const linkable =
            !last &&
            c.href !== `${ADMIN_BASE}` &&
            c.href !== `${ADMIN_BASE}/administration`;
          return (
            <li key={c.href} className="flex min-w-0 items-center gap-1">
              {i > 0 ? <ChevronRightIcon className="size-3 shrink-0" /> : null}
              {linkable ? (
                <Link href={c.href} className="hover:text-foreground truncate">
                  {c.label}
                </Link>
              ) : (
                <span
                  className={cn(
                    "truncate",
                    last && "text-foreground font-medium",
                  )}
                  aria-current={last ? "page" : undefined}
                >
                  {c.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Notifications() {
  const { items: products } = useCollection(COLLECTIONS.products);
  const { items: orders } = useCollection(COLLECTIONS.orders);
  // DISABLED with the Enquiries module.
  // const { items: support } = useCollection(COLLECTIONS.support);
  const low = products.filter(
    (p) => p.stock - p.reserved <= p.lowStockThreshold,
  );
  const received = orders.filter((o) => o.orderStatus === "Order Received");
  // const newSupport = support.filter((s) => s.status === "New");
  const count = low.length + received.length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Notifications, ${count} items`}
          className="relative"
        >
          <BellIcon />
          {count > 0 ? (
            <span className="bg-destructive absolute top-1 right-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold text-white">
              {count > 9 ? "9+" : count}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Needs attention</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`${ADMIN_BASE}/orders`}>
            {received.length} new order(s) awaiting packing
          </Link>
        </DropdownMenuItem>
        {/* Previously linked to the disabled Inventory page: `${ADMIN_BASE}/inventory` */}
        <DropdownMenuItem asChild>
          <Link href={`${ADMIN_BASE}/products`}>
            {low.length} product(s) low or out of stock
          </Link>
        </DropdownMenuItem>
        {/* DISABLED with the Enquiries module.
        <DropdownMenuItem asChild>
          <Link href={`${ADMIN_BASE}/support-enquiries`}>
            {newSupport.length} new support enquiry(ies)
          </Link>
        </DropdownMenuItem>
        */}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, ready, signOut, canAccess, homeHref } = useAdminAuth();
  const [collapsed, update] = usePersistedJson<boolean>(COLLAPSE_KEY, false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (ready && !session) router.replace(`${ADMIN_BASE}/login`);
  }, [ready, session, router]);

  if (!ready || !session) {
    return (
      <div
        className="flex min-h-dvh items-center justify-center"
        role="status"
        aria-label="Checking session"
      >
        <div className="w-64 space-y-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    );
  }

  const initials = session.name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <TooltipProvider>
      <div className="bg-background flex min-h-dvh">
        <aside
          className={cn(
            "bg-sidebar sticky top-0 hidden h-dvh shrink-0 flex-col transition-[width] duration-200 lg:flex print:hidden",
            collapsed ? "w-[4.5rem]" : "w-64",
          )}
        >
          <Brand collapsed={collapsed} />
          <NavList pathname={pathname} collapsed={collapsed} />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            className="bg-sidebar text-sidebar-foreground"
            showCloseButton={false}
          >
            <SheetTitle className="sr-only">Admin navigation</SheetTitle>
            <SheetDescription className="sr-only">
              Navigate between admin modules
            </SheetDescription>
            <Brand />
            <NavList
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="bg-card/95 border-border sticky top-0 z-30 flex h-14 print:hidden items-center gap-2 border-b px-3 backdrop-blur sm:px-5">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <MenuIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => update(() => !collapsed)}
            >
              {collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
            </Button>
            <div className="min-w-0 flex-1">
              <Breadcrumbs pathname={pathname} />
            </div>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link href="/store" target="_blank">
                <ExternalLinkIcon /> View store
              </Link>
            </Button>
            <Notifications />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="hover:bg-accent flex items-center gap-2 rounded-full py-1 pr-2 pl-1"
                  aria-label="Account menu"
                >
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden text-left text-xs leading-tight md:block">
                    <span className="block font-medium">{session.name}</span>
                    <span className="text-muted-foreground block">
                      {session.role}
                    </span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <span className="block text-sm">{session.name}</span>
                  <span className="text-muted-foreground block text-xs font-normal">
                    {session.email}
                  </span>
                  <span className="mt-1 block">
                    <Pill value="Active" />
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    signOut();
                    router.replace(`${ADMIN_BASE}/login`);
                  }}
                >
                  <LogOutIcon className="size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <main
            id="main-content"
            className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6"
          >
            {canAccess(pathname) ? (
              children
            ) : (
              <div
                role="alert"
                className="mx-auto max-w-md space-y-3 py-16 text-center"
              >
                <h1 className="font-display text-xl font-semibold">
                  Access denied
                </h1>
                <p className="text-muted-foreground text-sm">
                  You do not have permission to open this menu. Contact the
                  Administrator if you need access.
                </p>
                {homeHref ? (
                  <Button asChild>
                    <Link href={homeHref}>Go to my menus</Link>
                  </Button>
                ) : null}
              </div>
            )}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
