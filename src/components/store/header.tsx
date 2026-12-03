"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  ChevronDown,
  Bell,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingCart,
  ShieldCheck,
  User,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/components/store/auth-context";
import { useCart } from "@/components/store/cart-context";
import { BrandLogo } from "@/components/store/brand-logo";
import { PincodeSelect } from "@/components/store/pincode-select";
import { ProductThumb } from "@/components/shared/product-thumb";
import { resolveProductImage } from "@/lib/product-images";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useCollection } from "@/hooks/use-collection";
import { useSelectedPincode } from "@/hooks/use-selected-pincode";
import { isAvailableAt } from "@/lib/frontend-services/pincodes";
import { inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { searchProductsSync } from "@/lib/frontend-services/services";
import { SearchClearButton } from "@/components/tables/search-clear-button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/store/products", label: "Shop All", icon: Package },
];

function StoreNavigationLink({
  href,
  label,
  icon: Icon,
  active,
  onClick,
  className,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative inline-flex min-h-10 shrink-0 items-center gap-2 px-3 py-2 text-sm leading-5 font-medium text-[#14261a] transition-colors duration-300 ease-out hover:text-primary focus-visible:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 after:pointer-events-none after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:ease-out after:content-[''] group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100 motion-reduce:after:transition-none",
        active && "text-primary after:scale-x-100",
        className,
      )}
    >
      <Icon className="size-4 shrink-0 transition-colors duration-300" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}

type CategoryOption = { value: string; label: string };

function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { items: products } = useCollection(COLLECTIONS.products);
  const { items: categories } = useCollection(COLLECTIONS.categories);
  // The search and category currently applied to the page being viewed.
  const onResults = pathname === "/store/products";
  const appliedQ = onResults ? (params.get("q") ?? "") : "";
  const appliedCat = onResults
    ? (params.get("category") ?? "")
    : pathname.startsWith("/store/categories/")
      ? (pathname.split("/")[3] ?? "")
      : "";
  const [q, setQ] = useState(appliedQ);
  const [cat, setCat] = useState(appliedCat);
  const [synced, setSynced] = useState({ q: appliedQ, cat: appliedCat });
  // Follow the URL (refresh, Back, sidebar filters) without overwriting what is being typed.
  if (synced.q !== appliedQ || synced.cat !== appliedCat) {
    setSynced({ q: appliedQ, cat: appliedCat });
    setQ(appliedQ);
    setCat(appliedCat);
  }
  const [focused, setFocused] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(0);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const categoryRef = useRef<HTMLDivElement>(null);
  const categoryTriggerRef = useRef<HTMLButtonElement>(null);
  const categoryListId = useId();
  // Suggestions follow the input at lower priority so typing never stalls.
  const deferredQ = useDeferredValue(q);
  const [pincode] = useSelectedPincode();
  const suggestions = useMemo(
    () => searchProductsSync(products.filter((p) => isAvailableAt(p, pincode)), deferredQ),
    [products, deferredQ, pincode],
  );
  const categoryOptions = useMemo<CategoryOption[]>(() => {
    const roots = categories.filter((c) => !c.parentId && c.status === "Active");
    const preferredNames = ["Kitchen Appliances", "Large Appliances", "TV & Entertainment", "Home Comfort & Care", "Living & Dining", "Bedroom & Study"];
    const preferred = preferredNames
      .map((name) => roots.find((c) => c.name === name))
      .filter((c): c is (typeof roots)[number] => Boolean(c));
    const remaining = roots.filter((c) => !preferredNames.includes(c.name));
    return [
      { value: "", label: "All" },
      ...[...preferred, ...remaining].map((c) => ({ value: c.id, label: c.name })),
    ];
  }, [categories]);
  const selectedCategoryIndex = categoryOptions.findIndex((option) => option.value === cat);
  // Looked up in all categories so that a sub-category from the URL is named too.
  const selectedCategoryLabel = categories.find((c) => c.id === cat)?.name ?? "All";

  const go = (e?: FormEvent) => {
    e?.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (cat) p.set("category", cat);
    setFocused(false);
    setCategoryOpen(false);
    router.push(`/store/products?${p}`);
  };

  /** Empties the box and, on the results page, removes the applied search. */
  const clearSearch = () => {
    setQ("");
    if (!appliedQ) return;
    const p = new URLSearchParams(params);
    p.delete("q");
    router.replace(`${pathname}?${p}`);
  };

  const openCategoryMenu = (index = selectedCategoryIndex >= 0 ? selectedCategoryIndex : 0) => {
    setFocused(false);
    setActiveCategoryIndex(index);
    setCategoryOpen(true);
  };

  const selectCategory = (option: CategoryOption) => {
    setCat(option.value);
    setCategoryOpen(false);
    categoryTriggerRef.current?.focus();
  };

  useEffect(() => {
    if (!categoryOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!categoryRef.current?.contains(event.target as Node)) setCategoryOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCategoryOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [categoryOpen]);

  const onCategoryKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!categoryOpen) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openCategoryMenu(event.key === "ArrowUp" ? categoryOptions.length - 1 : Math.max(0, selectedCategoryIndex));
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveCategoryIndex((i) => (i + 1) % categoryOptions.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveCategoryIndex((i) => (i - 1 + categoryOptions.length) % categoryOptions.length);
        break;
      case "Home":
        event.preventDefault();
        setActiveCategoryIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveCategoryIndex(categoryOptions.length - 1);
        break;
      case "Enter":
      case " ": {
        event.preventDefault();
        const option = categoryOptions[activeCategoryIndex];
        if (option) selectCategory(option);
        break;
      }
      case "Escape":
        event.preventDefault();
        setCategoryOpen(false);
        categoryTriggerRef.current?.focus();
        break;
      case "Tab":
        setCategoryOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <form onSubmit={go} role="search" className="relative z-20 flex h-10 min-w-0 flex-1 rounded-md border border-[#dae8d3] bg-white">
      <div ref={categoryRef} className="relative z-20 shrink-0" onKeyDown={onCategoryKeyDown}>
        <button
          ref={categoryTriggerRef}
          type="button"
          role="combobox"
          aria-label={`Category: ${selectedCategoryLabel}`}
          aria-haspopup="listbox"
          aria-expanded={categoryOpen}
          aria-controls={categoryListId}
          aria-activedescendant={categoryOpen ? `${categoryListId}-option-${activeCategoryIndex}` : undefined}
          onClick={() => {
            if (categoryOpen) setCategoryOpen(false);
            else openCategoryMenu();
          }}
          className={`flex h-10 w-16 shrink-0 items-center justify-between gap-1 rounded-l-md border-r border-[#dae8d3] bg-[#ecf5e7] px-2.5 text-xs font-medium text-[#14261a] transition-colors hover:bg-[#dae8d3]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1f7a0c] sm:w-28 sm:px-3 lg:w-36`}
        >
          <span className="min-w-0 truncate text-left">{selectedCategoryLabel}</span>
          <ChevronDown
            aria-hidden="true"
            className={`size-3.5 shrink-0 text-[#0a3d0c] transition-transform duration-200 ${categoryOpen ? "rotate-180" : ""}`}
          />
        </button>
        {categoryOpen ? (
          <ul
            id={categoryListId}
            role="listbox"
            aria-label="Product category"
            className="absolute top-[calc(100%+0.35rem)] left-0 z-50 w-56 max-w-[calc(100vw-7rem)] overflow-hidden rounded-lg border border-[#dae8d3] bg-white py-1.5 shadow-lg sm:max-w-[14rem]"
          >
            {categoryOptions.map((option, index) => {
              const selected = option.value === cat;
              const active = index === activeCategoryIndex;
              return (
                <li key={option.value || "all"}>
                  <button
                    type="button"
                    role="option"
                    id={`${categoryListId}-option-${index}`}
                    aria-selected={selected}
                    onClick={() => selectCategory(option)}
                    onMouseEnter={() => setActiveCategoryIndex(index)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors ${
                      selected
                        ? "bg-[#ecf5e7] font-semibold text-[#0a3d0c]"
                        : `text-[#14261a] hover:bg-[#f7faf5] ${active ? "bg-[#f7faf5]" : ""}`
                    }`}
                  >
                    <span className="truncate">{option.label}</span>
                    {selected ? <span className="size-1.5 shrink-0 rounded-full bg-[#1f7a0c]" aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => {
          clearTimeout(blurTimer.current);
          setCategoryOpen(false);
          setFocused(true);
        }}
        onBlur={() => (blurTimer.current = setTimeout(() => setFocused(false), 150))}
        placeholder="Search refrigerators, sofas, TVs..."
        aria-label="Search products"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent px-3 pr-16 text-sm text-[#14261a] outline-none placeholder:text-[#64748B]"
      />
      <SearchClearButton
        values={[q || appliedQ]}
        onClear={clearSearch}
        inlineClassName="right-[calc(2.5rem+0.75rem)] text-[#64748B] hover:text-[#14261a] sm:right-[calc(3rem+0.75rem)]"
      />
      <button
        type="submit"
        aria-label="Search"
        className="bg-primary hover:bg-primary-hover grid w-10 shrink-0 place-items-center rounded-r-md text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:w-12"
      >
        <Search className="size-4" />
      </button>
      {focused && q.trim().length >= 2 ? (
        <div className="absolute top-[calc(100%+0.35rem)] right-0 left-0 z-40 overflow-hidden rounded-md border border-[#dae8d3] bg-white shadow-lg">
          {suggestions.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[#64748B]">No products match “{q}”.</p>
          ) : (
            <ul>
              {suggestions.map((p) => (
                <li key={p.id}>
                  <Link href={`/store/products/${p.id}`} onClick={() => setFocused(false)} className="flex items-center gap-3 px-3 py-2 text-sm text-[#14261a] hover:bg-[#ecf5e7]">
                    <ProductThumb seed={p.categoryId} imageUrl={resolveProductImage(p)} alt="" className="size-9 shrink-0 rounded" />
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <span className="text-xs font-semibold">{inr(p.price)}</span>
                  </Link>
                </li>
              ))}
              <li>
                <button type="submit" className="text-primary w-full border-t border-[#dae8d3] px-4 py-2 text-left text-xs font-semibold hover:bg-[#ecf5e7]">
                  See all results for “{q}”
                </button>
              </li>
            </ul>
          )}
        </div>
      ) : null}
    </form>
  );
}

export function Header() {
  const { customer, signOut } = useAuth();
  const { count } = useCart();
  const { items: notifications } = useCollection(COLLECTIONS.notifications);
  const unread = customer ? notifications.filter((n) => !n.read && n.email === customer.email.toLowerCase()).length : 0;
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const first = customer?.name.split(" ")[0];

  return (
    <header className="sticky top-0 z-30 print:hidden">
      <div className="border-b border-[#dae8d3] bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-4">
          <button className="grid size-9 shrink-0 place-items-center rounded-md text-[#0a3d0c] hover:bg-[#ecf5e7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f7a0c] sm:size-10 lg:hidden" aria-label="Open menu" onClick={() => setMenu(true)}>
            <Menu className="size-5" />
          </button>
          <Link href="/store" aria-label="Store home" className="mr-0.5 flex shrink-0 items-center sm:mr-1">
            <span className="sm:hidden"><BrandLogo compact /></span>
            <span className="hidden sm:block"><BrandLogo /></span>
          </Link>
          <Link href="/store/account/orders" className="hidden shrink-0 text-xs leading-tight text-[#64748B] hover:text-[#0a3d0c] md:mr-1 md:block">
            Track
            <span className="flex items-center gap-1 text-sm font-bold text-[#0a3d0c]">
              <MapPin className="size-3.5" /> Orders
            </span>
          </Link>
          <Suspense fallback={<div className="h-10 min-w-0 flex-1" />}>
            <SearchBox />
          </Suspense>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="ml-0.5 shrink-0 text-left text-xs leading-tight text-[#64748B] hover:text-[#0a3d0c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f7a0c] sm:ml-0" aria-label="Account menu">
                <span className="hidden sm:block">{customer ? `Hello, ${first}` : "Hello, sign in"}</span>
                <span className="flex items-center gap-1.5 text-sm font-bold text-[#0a3d0c]">
                  <User className="size-4 sm:hidden" />
                  <span className="hidden sm:inline">Account</span>
                  <ChevronDown className="hidden size-3.5 sm:block" />
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {customer ? (
                <>
                  <DropdownMenuLabel>{customer.name}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link href="/store/account">Profile</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/store/account/orders">My orders</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/store/account/addresses">Addresses</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/store/account/notifications">Notifications{unread > 0 ? ` (${unread})` : ""}</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/store/account/support">Customer Service</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => { signOut(); router.push("/store"); }}>
                    <LogOut className="size-4" /> Sign out
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem asChild><Link href="/store/login">Sign in</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/store/register">Create account</Link></DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          {customer ? (
            <Link href="/store/account/notifications" aria-label={`Notifications, ${unread} unread`} className="relative ml-0.5 shrink-0 text-[#0a3d0c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f7a0c] sm:ml-0">
              <Bell className="size-6" />
              {unread > 0 ? <span className="absolute -top-2 -right-2 grid min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] leading-4 font-bold text-white">{unread}</span> : null}
            </Link>
          ) : null}
          <Link href="/store/cart" aria-label={`Cart, ${count} items`} className="relative ml-0.5 flex shrink-0 items-center gap-1.5 text-[#0a3d0c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f7a0c] sm:ml-0">
            <span className="relative">
              <ShoppingCart className="size-6" />
              <span className="bg-primary absolute -top-2 -right-2 grid min-w-4 place-items-center rounded-full px-1 text-[10px] leading-4 font-bold">{count}</span>
            </span>
            <span className="hidden text-sm font-bold sm:inline">Cart</span>
          </Link>
        </div>
      </div>
      <nav aria-label="Store sections" className="border-b border-[#dae8d3] bg-white/95">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-1.5">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <StoreNavigationLink key={href} href={href} label={label} icon={Icon} active={active} className="hidden lg:inline-flex" />
            );
          })}
          <StoreNavigationLink
            href="/admin-ui"
            label="Admin"
            icon={ShieldCheck}
            active={pathname === "/admin-ui" || pathname.startsWith("/admin-ui/")}
            className="order-last hidden lg:inline-flex"
          />
          <PincodeSelect className="w-full sm:w-auto lg:ml-auto" />
        </div>
      </nav>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="bg-white text-[#14261a]">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Store navigation</SheetDescription>
          <div className="border-b p-4"><BrandLogo /></div>
          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {[...NAV, { href: "/store/account/orders", label: "Track Orders", icon: MapPin }].map(({ href, label, icon: Icon }) => (
              <StoreNavigationLink
                key={href}
                href={href}
                label={label}
                icon={Icon}
                active={pathname === href || pathname.startsWith(`${href}/`)}
                onClick={() => setMenu(false)}
                className="w-full"
              />
            ))}
            <div className="my-2 border-t" />
            {customer ? (
              <button className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 font-medium hover:bg-[#ecf5e7]" onClick={() => { signOut(); setMenu(false); router.push("/store"); }}>
                <LogOut className="size-4" /> Sign out
              </button>
            ) : (
              <StoreNavigationLink href="/store/login" label="Sign in" icon={User} active={pathname === "/store/login"} onClick={() => setMenu(false)} className="w-full" />
            )}
            <StoreNavigationLink href="/admin-ui" label="Admin" icon={ShieldCheck} active={pathname === "/admin-ui" || pathname.startsWith("/admin-ui/")} onClick={() => setMenu(false)} className="w-full" />
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
