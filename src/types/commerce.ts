/**
 * Phase 1 (frontend-only) domain models for the MannaiOnline Home Appliances & Furniture store.
 *
 * These mirror what the Phase 2 API is expected to return, so the UI can later
 * swap the mock services for real ones without reshaping its props.
 */

export type RecordStatus = "Active" | "Inactive";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  parentId: string | null;
  icon: string;
  imageUrl: string;
  status: RecordStatus;
}

export interface Vendor {
  id: string;
  name: string;
  vendorPoc: string;
  officePhone: string;
  mobileNumber: string;
  alternativeMobile: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  gstNumber: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  bankDetails: string;
  /** Kept for existing purchase and vendor data compatibility. */
  contactPerson: string;
  email: string;
  phone: string;
  gstin: string;
  status: RecordStatus;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  vendorId: string;
  brand: string;
  description: string;
  specifications: Record<string, string>;
  /** Weighted-average cost, recalculated on every received purchase. */
  costPrice: number;
  /** Selling price shown in the store. */
  price: number;
  mrp: number;
  stock: number;
  reserved: number;
  lowStockThreshold: number;
  weightGrams: number;
  /** Display text built from the three dimensions, e.g. "10 x 6 x 3 cm". */
  dimensions: string;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  imageUrls: string[];
  /** PIN codes where the product is sold; absent or empty means every serviceable area. */
  pincodes?: string[];
  tags: string[];
  rating: number;
  reviewCount: number;
  badge: string;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  id: string;
  label: string;
  addressType?: "Home" | "Office" | "Other";
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  country?: string;
  pincode: string;
  isDefault: boolean;
}

/** A delivery area managed by the Administrator. */
export interface ServicePincode {
  id: string;
  pincode: string;
  area: string;
  status: RecordStatus;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone: string;
  status: RecordStatus;
  emailVerified: boolean;
  /** Frontend-only demo credential kept in browser storage; a real backend must hash it. */
  password?: string;
  /** PIN code given at registration (absent on older accounts). */
  pincode?: string;
  addresses: Address[];
  createdAt: string;
}

export type OrderStatus =
  "Order Received" | "Packing" | "Shipment" | "Delivered" | "Cancelled";
export type PaymentStatus = "Paid" | "Pending" | "Failed" | "Refunded";

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  qty: number;
}

export interface TimelineEvent {
  status: OrderStatus;
  at: string;
  note: string;
}

export interface Shipment {
  courier: string;
  awb: string;
  trackingUrl: string;
  expectedDelivery: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCode: string;
  tax: number;
  /** GST split fixed when the order was placed; later configuration changes do not alter it. */
  taxType?: "None" | "CGST+SGST" | "IGST";
  cgst?: number;
  sgst?: number;
  igst?: number;
  shipping: number;
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  transactionId: string;
  orderStatus: OrderStatus;
  shippingAddress: Address;
  billingAddress: Address;
  shipment: Shipment;
  timeline: TimelineEvent[];
  cancelReason: string;
  createdAt: string;
}

export type StockMovementType =
  | "Purchase"
  | "Sale"
  | "Adjustment"
  | "Cancellation"
  | "Opening"
  | "Stock In"
  | "Stock Out";

export interface StockMovement {
  id: string;
  productId: string;
  type: StockMovementType;
  quantity: number;
  balanceAfter: number;
  reference: string;
  note: string;
  createdAt: string;
}

export type PurchaseStatus = "Draft" | "Ordered" | "Received" | "Cancelled";

export interface PurchaseLine {
  productId: string;
  quantity: number;
  unitCost: number;
  /** Figures captured when the purchase was confirmed (absent on older records). */
  oldStock?: number;
  oldCost?: number;
  oldPrice?: number;
  newStock?: number;
  newCost?: number;
  newPrice?: number;
}

export interface PurchaseOrder {
  id: string;
  vendorId: string;
  lines: PurchaseLine[];
  total: number;
  status: PurchaseStatus;
  notes: string;
  orderedAt: string;
  receivedAt: string;
}

/** Module 1.6 - homepage banner. */
export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  sortOrder: number;
  active: boolean;
}

/** FSD module 11: promotional campaign shown on the customer homepage (image, content, link, action button). */
export interface Campaign {
  id: string;
  title: string;
  content: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  /** Local date-time (YYYY-MM-DDTHH:mm) the campaign starts showing; blank = immediately. */
  startAt: string;
  /** Local date-time (YYYY-MM-DDTHH:mm) the campaign stops showing. Records saved before this field existed may lack it. */
  endAt?: string;
  sortOrder: number;
  active: boolean;
}

export interface PromoCode {
  id: string;
  code: string;
  /** Promo Name / Description (optional). */
  name: string;
  discountType: "Percentage";
  discountPercent: number;
  minOrderAmount: number;
  maxUses: number;
  /** Successful redemptions (counted only after payment confirmation). */
  usedCount: number;
  /** Local date-time (YYYY-MM-DDTHH:mm); empty = valid immediately. */
  startAt: string;
  /** Local date-time (YYYY-MM-DDTHH:mm); empty = no expiry. */
  endAt: string;
  active: boolean;
}

export type RefundStatus = "Initiated" | "Processing" | "Completed" | "Failed";

/** Audit entry: who moved a refund to which status, and when. */
export interface RefundEvent {
  status: RefundStatus;
  at: string;
  by: string;
  note: string;
}

export interface Refund {
  id: string;
  orderId: string;
  customerName: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  requestedAt: string;
  note: string;
  /** The original payment being refunded. */
  paymentTransactionId?: string;
  /** Reference issued by the gateway (or entered during reconciliation). */
  gatewayRefundId?: string;
  updatedAt?: string;
  completedAt?: string;
  attempts?: number;
  failureReason?: string;
  history?: RefundEvent[];
}

export interface Invoice {
  id: string;
  number: string;
  orderId: string;
  customerName: string;
  amount: number;
  tax: number;
  status: "Issued" | "Paid" | "Void";
  issuedAt: string;
}

/** A message sent to a customer (email notification or request-status update), kept in their inbox. */
export interface CustomerNotification {
  id: string;
  /** Recipient email address, lower case. */
  email: string;
  category: "Order" | "Invoice" | "Refund" | "Request";
  title: string;
  message: string;
  /** Storefront page to open, or empty. */
  link: string;
  createdAt: string;
  read: boolean;
}

/** Outbox record for an invoice email (frontend simulation: nothing is actually sent). */
export interface InvoiceEmail {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  orderId: string;
  to: string;
  from: string;
  subject: string;
  body: string;
  attachment: string;
  status: "Simulated send" | "Not sent";
  reason: string;
  createdAt: string;
}

export type TrainingLevel = "Beginner" | "Intermediate" | "Advanced";
export type TrainingStatus = "Available Now" | "Coming Soon" | "Closed";

export interface TrainingProgram {
  id: string;
  title: string;
  description: string;
  /** Uploaded image (data URL) or an image URL; empty when none. */
  image: string;
  instructor: string;
  /** Descriptive text, e.g. "2 Days / 16 Hours". */
  duration: string;
  startDate: string;
  endDate: string;
  level: TrainingLevel;
  status: TrainingStatus;
  /** Maximum seats; null when not entered. */
  seats: number | null;
  /** Fee in INR; 0 means free training. */
  price: number;
  /** Comma-separated topics. */
  topics: string;
}

/** Research & Support / quotation flow: New → Reviewing → Contacted → Supported / Closed. */
export type RequestStatus =
  "New" | "Reviewing" | "Contacted" | "Supported" | "Closed";
/** Project Requests flow (Scope 3.x): New → Reviewing → Quoted → Completed / Rejected. */
export type ProjectRequestStatus =
  "New" | "Reviewing" | "Quoted" | "Completed" | "Rejected";

export interface TrainingRegistration {
  id: string;
  programId: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: RequestStatus;
  adminNotes: string;
  createdAt: string;
}

/** A supporting document kept with an enquiry (data URL, so it stays in this browser). */
export interface StoredFile {
  name: string;
  data: string;
}

export interface ProjectRequest {
  id: string;
  title: string;
  description: string;
  requirements: string;
  institution: string;
  name: string;
  email: string;
  phone: string;
  attachments: string[];
  files?: StoredFile[];
  status: ProjectRequestStatus;
  adminNotes: string;
  createdAt: string;
}

export interface QuotationRequest {
  id: string;
  /** Present when the request started from a specific product card/detail page. */
  productId?: string;
  productName: string;
  quantity: number;
  requirements: string;
  name: string;
  email: string;
  phone: string;
  status: RequestStatus;
  adminNotes: string;
  createdAt: string;
}

export interface ResearchEnquiry {
  id: string;
  title: string;
  description: string;
  supportRequired: string;
  name: string;
  email: string;
  phone: string;
  attachments: string[];
  files?: StoredFile[];
  status: RequestStatus;
  adminNotes: string;
  createdAt: string;
}

export interface SupportEnquiry {
  id: string;
  subject: string;
  message: string;
  priority: "Low" | "Medium" | "High";
  name: string;
  email: string;
  phone: string;
  status: RequestStatus;
  adminNotes: string;
  createdAt: string;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  phone: string;
  manager: string;
  pickupLocation: boolean;
  status: RecordStatus;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleId: string;
  branchId: string;
  status: RecordStatus;
  lastLogin: string;
  /** Frontend-only demo credential kept in browser storage; a real backend must hash it. */
  password?: string;
  /** Admin Panel menu hrefs this user may open (BRD 1.1). */
  menuAccess?: string[];
}

export interface Role {
  id: string;
  name: string;
  description: string;
  isSuperAdmin: boolean;
  /** Permission keys in `module:action` form. */
  permissions: string[];
  status: RecordStatus;
}

export interface StoreSettings {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  currency: string;
  pricingMarginPercent: number;
  gstPercent: number;
  manualBaseCharge: number;
  manualPerKgCharge: number;
  freeDeliveryEnabled: boolean;
  freeShippingAbove: number;
  pickupLocation: string;
  orderPrefix: string;
  invoicePrefix: string;
  razorpayEnabled: boolean;
  codEnabled: boolean;
  notifyOrderEmail: boolean;
  notifyLowStock: boolean;
  notifyNewEnquiry: boolean;
  invoiceFooter: string;
  organizationName: string;
  organizationGstin: string;
  organizationAddress: string;
  // Module 1.3 - Global Parameters / Configuration
  maxOrderQuantity: number;
  /** Hours after placement in which a customer may cancel; 0 switches cancellation off. */
  cancellationWindowHours: number;
  gstEnabled: boolean;
  pickupPincode: string;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  senderEmail: string;
  senderName: string;
  smtpHost: string;
  smtpPort: number;
  smtpUsername: string;
  smtpPassword: string;
  smtpUseSsl: boolean;
  testRecipientEmail: string;
  orderStartSequence: number;
  invoiceStartSequence: number;
  invoiceEmailSubject: string;
  invoiceEmailBody: string;
  termsSource: "Write Text" | "Upload File" | "External URL";
  termsText: string;
  termsFileName: string;
  termsFileData: string;
  termsUrl: string;
  trainingImage: string;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  createdAt: string;
}
