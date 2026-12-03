import {
  BadgePercentIcon,
  BarChart3Icon,
  BoxesIcon,
  BuildingIcon,
  ClipboardListIcon,
  CreditCardIcon,
  ImageIcon,
  MapPinIcon,
  // HeadphonesIcon,
  LayoutDashboardIcon,
  MegaphoneIcon,
  PackageIcon,
  // QuoteIcon,
  ReceiptIcon,
  RotateCcwIcon,
  ShoppingBagIcon,
  SlidersHorizontalIcon,
  TagsIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
  FolderKanbanIcon,
  CalculatorIcon,
  type LucideIcon,
} from "lucide-react";

export const ADMIN_BASE = "/admin-ui";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Kept in nav data for routing/permissions, but omitted from the visible sidebar. */
  hiddenFromSidebar?: boolean;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

const p = (path: string) => `${ADMIN_BASE}/${path}`;

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: p("dashboard"), icon: LayoutDashboardIcon },
    ],
  },
  {
    label: "Administration",
    items: [
      // Organization and Branches are disabled because this application has no branch network.
      {
        label: "User Management",
        href: p("administration/users"),
        icon: UsersIcon,
      },
      { label: "Pincodes", href: p("pincodes"), icon: MapPinIcon },
      {
        label: "Global Parameters",
        href: p("administration/global-parameters"),
        icon: SlidersHorizontalIcon,
      },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { label: "Customer Management", href: p("customers"), icon: UsersIcon },
      { label: "Categories", href: p("categories"), icon: FolderKanbanIcon },
      { label: "Subcategories", href: p("subcategories"), icon: TagsIcon },
      { label: "Vendors", href: p("vendors"), icon: BuildingIcon },
      { label: "Products", href: p("products"), icon: PackageIcon },
    ],
  },
  {
    label: "Stock & Pricing",
    items: [
      { label: "Purchase Entry", href: p("purchases"), icon: ShoppingBagIcon },
      { label: "Stock In / Out", href: p("stock"), icon: BoxesIcon },
      // DISABLED: this application has no separate Inventory module.
      // {
        // label: "Inventory",
        // href: p("inventory"),
        // icon: BoxesIcon,
        // hiddenFromSidebar: true,
      // },
      {
        label: "Pricing",
        href: p("pricing"),
        icon: CalculatorIcon,
        hiddenFromSidebar: true,
      },
    ],
  },
  {
    label: "Marketing",
    items: [
      { label: "Banner Management", href: p("banners"), icon: ImageIcon },
      { label: "Campaigns", href: p("campaigns"), icon: MegaphoneIcon },
      { label: "Promo Codes", href: p("promo-codes"), icon: BadgePercentIcon },
    ],
  },
  {
    label: "Sales",
    items: [
      { label: "Orders", href: p("orders"), icon: ClipboardListIcon },
      { label: "Delivery", href: p("delivery"), icon: TruckIcon },
      { label: "Payments", href: p("payments"), icon: CreditCardIcon },
      { label: "Refunds", href: p("refunds"), icon: RotateCcwIcon },
      { label: "Invoices", href: p("invoices"), icon: ReceiptIcon },
    ],
  },
  // DISABLED: the Enquiries module is not currently used.
  // {
  //   label: "Enquiries",
  //   items: [
  //     {
  //       label: "Workshop Registrations",
  //       href: p("training-registrations"),
  //       icon: ClipboardListIcon,
  //     },
  //     {
  //       label: "Quotation Requests",
  //       href: p("quotation-requests"),
  //       icon: QuoteIcon,
  //     },
  //     {
  //       label: "Support Enquiries",
  //       href: p("support-enquiries"),
  //       icon: HeadphonesIcon,
  //     },
  //   ],
  // },
  {
    label: "Insights",
    items: [{ label: "Reports", href: p("reports"), icon: BarChart3Icon }],
  },
];

/** Finds the sidebar menu that owns a path, preferring the most specific href. */
export function menuForPath(pathname: string): AdminNavItem | null {
  let best: AdminNavItem | null = null;
  for (const group of ADMIN_NAV) {
    for (const item of group.items) {
      const match =
        pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (match && (!best || item.href.length > best.href.length)) best = item;
    }
  }
  return best;
}

export const ADMIN_SEGMENT_LABELS: Record<string, string> = {
  "admin-ui": "Admin",
  administration: "Administration",
  users: "User Management",
  customers: "Customer Management",
  "role-permissions": "Role Permissions",
  "global-parameters": "Global Parameters / Configuration",
  "promo-codes": "Promo Codes",
  subcategories: "Subcategories",
  "training-registrations": "Workshop Registrations",
  "quotation-requests": "Quotation Requests",
  "support-enquiries": "Support Enquiries",
};

export { TagsIcon, WalletIcon };
