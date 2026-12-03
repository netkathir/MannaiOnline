import type { AdminUser, Branch, Role, StoreSettings } from "@/types/commerce";

export const PERMISSION_MODULES = [
  "Dashboard",
  "Administration",
  "Customers",
  "Categories",
  "Vendors",
  "Products",
  "Purchases",
  // DISABLED: this application has no separate Inventory module.
  // "Inventory",
  "Pricing",
  "Campaigns",
  "Promo Codes",
  "Orders",
  "Delivery",
  "Payments",
  "Refunds",
  "Invoices",
  "Training",
  "Enquiries",
  "Reports",
  "Settings",
] as const;

export const PERMISSION_ACTIONS = ["view", "create", "edit", "delete"] as const;

export const permissionKey = (module: string, action: string) =>
  `${module}:${action}`;

const all = PERMISSION_MODULES.flatMap((m) =>
  PERMISSION_ACTIONS.map((a) => permissionKey(m, a)),
);
const only = (
  modules: string[],
  actions: readonly string[] = PERMISSION_ACTIONS,
) => modules.flatMap((m) => actions.map((a) => permissionKey(m, a)));

export const MOCK_ROLES: Role[] = [
  {
    id: "ROLE-001",
    name: "Super Admin",
    description: "Full access to every module and setting.",
    isSuperAdmin: true,
    permissions: all,
    status: "Active",
  },
  {
    id: "ROLE-002",
    name: "Store Manager",
    description: "Manages the appliance & furniture catalogue, orders, deliveries and customers.",
    isSuperAdmin: false,
    permissions: [
      ...only(["Dashboard", "Reports"], ["view"]),
      ...only([
        "Products",
        "Categories",
        "Vendors",
        "Purchases",
        // "Inventory", // disabled module
        "Orders",
        "Delivery",
      ]),
      ...only(["Customers", "Payments", "Invoices"], ["view"]),
    ],
    status: "Active",
  },
  {
    id: "ROLE-003",
    name: "Support Executive",
    description: "Handles customer enquiries, demos & workshops, installation requests and order look-ups.",
    isSuperAdmin: false,
    permissions: [
      ...only(["Enquiries", "Training"], ["view", "edit"]),
      ...only(["Orders", "Customers"], ["view"]),
    ],
    status: "Active",
  },
  {
    id: "ROLE-004",
    name: "Accountant",
    description: "Reviews payments, refunds, invoices and financial reports.",
    isSuperAdmin: false,
    permissions: only(
      ["Payments", "Refunds", "Invoices", "Reports", "Pricing"],
      ["view", "edit"],
    ),
    status: "Active",
  },
];

export const MOCK_BRANCHES: Branch[] = [
  {
    id: "BR-001",
    name: "Chennai Main Showroom",
    code: "CHN-HO",
    city: "Chennai",
    state: "Tamil Nadu",
    phone: "044 4012 3456",
    manager: "Ravi Chandran",
    pickupLocation: true,
    status: "Active",
  },
  {
    id: "BR-002",
    name: "Coimbatore Warehouse",
    code: "CBE-WH",
    city: "Coimbatore",
    state: "Tamil Nadu",
    phone: "0422 455 7788",
    manager: "Anitha Selvam",
    pickupLocation: false,
    status: "Active",
  },
  {
    id: "BR-003",
    name: "Madurai Furniture Gallery",
    code: "MDU-FG",
    city: "Madurai",
    state: "Tamil Nadu",
    phone: "0452 412 9988",
    manager: "Naveen Kumar",
    pickupLocation: false,
    status: "Inactive",
  },
];

export const MOCK_ADMIN_USERS: AdminUser[] = [
  {
    id: "USR-001",
    name: "Admin User",
    email: "admin@mannaionline.in",
    phone: "9000000001",
    roleId: "ROLE-001",
    branchId: "BR-001",
    status: "Active",
    lastLogin: "2026-11-18T08:45:00.000Z",
  },
  {
    id: "USR-002",
    name: "Ravi Chandran",
    email: "ravi@mannaionline.in",
    phone: "9000000002",
    roleId: "ROLE-002",
    branchId: "BR-001",
    status: "Active",
    lastLogin: "2026-11-17T17:10:00.000Z",
  },
  {
    id: "USR-003",
    name: "Anitha Selvam",
    email: "anitha@mannaionline.in",
    phone: "9000000003",
    roleId: "ROLE-002",
    branchId: "BR-002",
    status: "Active",
    lastLogin: "2026-11-16T10:22:00.000Z",
  },
  {
    id: "USR-004",
    name: "Divya Support",
    email: "support@mannaionline.in",
    phone: "9000000004",
    roleId: "ROLE-003",
    branchId: "BR-001",
    status: "Active",
    lastLogin: "2026-11-18T09:05:00.000Z",
  },
  {
    id: "USR-005",
    name: "Suresh Accounts",
    email: "accounts@mannaionline.in",
    phone: "9000000005",
    roleId: "ROLE-004",
    branchId: "BR-001",
    status: "Inactive",
    lastLogin: "2026-10-02T12:00:00.000Z",
  },
];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "MannaiOnline Home Appliances",
  supportEmail: "support@mannaionline.in",
  supportPhone: "9840012345",
  currency: "INR",
  pricingMarginPercent: 30,
  gstPercent: 18,
  manualBaseCharge: 60,
  manualPerKgCharge: 40,
  freeDeliveryEnabled: true,
  freeShippingAbove: 1999,
  pickupLocation: "Chennai Main Showroom",
  orderPrefix: "SO",
  invoicePrefix: "INV",
  razorpayEnabled: true,
  codEnabled: false,
  notifyOrderEmail: true,
  notifyLowStock: true,
  notifyNewEnquiry: true,
  invoiceFooter:
    "Thank you for shopping with MannaiOnline Home Appliances & Furniture. Warranty is provided by the respective brand. Goods once delivered and installed cannot be returned.",
  organizationName: "MannaiOnline Home Appliances & Furniture",
  organizationGstin: "33ABCFS1234L1Z5",
  organizationAddress: "No. 24, Anna Salai, Chennai, Tamil Nadu 600002",
  maxOrderQuantity: 10,
  cancellationWindowHours: 24,
  gstEnabled: true,
  pickupPincode: "600002",
  razorpayKeyId: "",
  razorpayKeySecret: "",
  senderEmail: "noreply@mannaionline.in",
  senderName: "MannaiOnline Home Appliances",
  smtpHost: "",
  smtpPort: 587,
  smtpUsername: "",
  smtpPassword: "",
  smtpUseSsl: true,
  testRecipientEmail: "",
  orderStartSequence: 1,
  invoiceStartSequence: 1,
  invoiceEmailSubject: "Your MannaiOnline Home Appliances invoice",
  invoiceEmailBody:
    "Dear customer,\n\nThank you for your order. Please find your invoice attached.\n\nRegards,\nMannaiOnline Home Appliances & Furniture",
  termsSource: "Write Text",
  termsText: "",
  termsFileName: "",
  termsFileData: "",
  termsUrl: "",
  trainingImage: "",
};
