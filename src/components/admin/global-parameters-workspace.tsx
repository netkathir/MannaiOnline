"use client";

import {
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { PencilIcon, SaveIcon, SendIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";

import {
  Field,
  PageHead,
  Panel,
  SelectBox,
  TabBar,
} from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useCollection, useSettings } from "@/hooks/use-collection";
// import { inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
// import { INVOICE_EMAIL_PLACEHOLDERS, renderInvoiceTemplate, smtpProblem } from "@/lib/frontend-services/invoice-email";
import {
  isValidGstin,
  isValidMobileNumber,
  normalizeGstin,
  sanitizeMobileNumber,
} from "@/lib/frontend-services/validation";
import type { StoreSettings } from "@/types/commerce";

/**
 * Module 1.3 - Global Parameters / Configuration (frontend only).
 *
 * Every form reads and writes the browser-only settings store used by the rest
 * of this console. Nothing is sent to an API, database or external service.
 */

type Draft = Record<string, string | boolean>;
type Errors = Record<string, string>;
type SettingKey = keyof StoreSettings;

interface Ctx {
  draft: Draft;
  errors: Errors;
  dirty: boolean;
  editing: boolean;
  set: (name: string, value: string | boolean) => void;
  setError: (name: string, message: string) => void;
}

interface SectionDef {
  id: string;
  tab: string;
  title: string;
  description: string;
  keys: SettingKey[];
  validate: (d: Draft) => Errors;
  toChanges: (d: Draft) => Partial<StoreSettings>;
  render: (c: Ctx, saved: StoreSettings) => ReactNode;
}

// function InvoiceEmailPreview({ subject, body, smtpIssue }: { subject: string; body: string; smtpIssue: string }) {
//   const [settings] = useSettings();
//   const yy = String(new Date().getFullYear()).slice(-2);
//   const vars = { customerName: "Asha Kumar", invoiceNumber: `INV${yy}-0001`, orderId: `SO${yy}-0001`, amount: inr(1180), storeName: settings.storeName };
//   return (
//     <div className="space-y-3 sm:col-span-2">
//       <p className="text-muted-foreground text-xs">
//         You can use these placeholders in the subject and body:{" "}
//         {INVOICE_EMAIL_PLACEHOLDERS.map((p) => (
//           <code key={p.token} title={p.meaning} className="bg-muted mr-1.5 rounded px-1 py-0.5">
//             {p.token}
//           </code>
//         ))}
//         The invoice is attached automatically and the email goes to the customer&apos;s registered address.
//       </p>
//       {smtpIssue ? (
//         <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
//           {smtpIssue} Until then, invoice emails are recorded as &quot;Not sent&quot;.
//         </p>
//       ) : null}
//       <div className="bg-muted/40 rounded-lg border p-4 text-sm">
//         <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-wide uppercase">Preview (sample data)</p>
//         <p className="font-medium">{renderInvoiceTemplate(subject, vars) || "-"}</p>
//         <p className="mt-2 whitespace-pre-wrap">{renderInvoiceTemplate(body, vars) || "-"}</p>
//         <p className="text-muted-foreground mt-3 text-xs">Attachment: {vars.invoiceNumber}.html</p>
//       </div>
//     </div>
//   );
// }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_FILE_BYTES = 1024 * 1024;

const str = (d: Draft, k: string) =>
  typeof d[k] === "string" ? (d[k] as string).trim() : "";
const flag = (d: Draft, k: string) => d[k] === true;
const num = (d: Draft, k: string) => Number(str(d, k));
const isNumber = (v: string) => v !== "" && Number.isFinite(Number(v));
const isWhole = (v: string) => /^\d+$/.test(v);

function requireText(e: Errors, d: Draft, k: string, label: string) {
  if (str(d, k) === "") e[k] = `${label} is required.`;
}
function requireEmail(e: Errors, d: Draft, k: string, label: string) {
  const v = str(d, k);
  if (v === "") e[k] = `${label} is required.`;
  else if (!EMAIL.test(v)) e[k] = "Enter a valid email address.";
}
function requireTenDigitPhone(e: Errors, d: Draft, k: string, label: string) {
  const v = str(d, k);
  if (v === "") e[k] = `${label} is required.`;
  else if (!isValidMobileNumber(v))
    e[k] = `Enter a valid 10-digit ${label.toLowerCase()} (numbers only).`;
}
function requireGstin(e: Errors, d: Draft, k: string, label: string) {
  const v = str(d, k);
  if (v === "") e[k] = `${label} is required.`;
  else if (!isValidGstin(v))
    e[k] = "Enter a valid 15-character GST number (e.g. 33AAFCG1234L1Z5).";
}
/** Non-negative decimal; `max` optional. */
function requireDecimal(
  e: Errors,
  d: Draft,
  k: string,
  label: string,
  max?: number,
) {
  const v = str(d, k);
  if (v === "") e[k] = `${label} is required.`;
  else if (!isNumber(v)) e[k] = "Enter a valid number.";
  else if (Number(v) < 0) e[k] = `${label} cannot be negative.`;
  else if (max !== undefined && Number(v) > max)
    e[k] = `${label} cannot be more than ${max}.`;
}
function requireWhole(
  e: Errors,
  d: Draft,
  k: string,
  label: string,
  min = 1,
  max?: number,
) {
  const v = str(d, k);
  if (v === "") e[k] = `${label} is required.`;
  else if (!isWhole(v)) e[k] = `${label} must be a whole number.`;
  else if (Number(v) < min) e[k] = `${label} must be at least ${min}.`;
  else if (max !== undefined && Number(v) > max)
    e[k] = `${label} must be at most ${max}.`;
}

function initDraft(saved: StoreSettings, keys: SettingKey[]): Draft {
  const d: Draft = {};
  for (const k of keys) {
    const v = saved[k];
    const text = String(v ?? "");
    if (k === "supportPhone") d[k] = sanitizeMobileNumber(text);
    else if (k === "organizationGstin") d[k] = normalizeGstin(text);
    else d[k] = typeof v === "boolean" ? v : text;
  }
  return d;
}

/* -------------------------------------------------------------------------- */
/*  Field helpers                                                             */
/* -------------------------------------------------------------------------- */

function TextField({
  c,
  name,
  label,
  type = "text",
  required,
  hint,
  placeholder,
  className,
  transform,
  inputMode,
  maxLength,
}: {
  c: Ctx;
  name: string;
  label: string;
  type?: "text" | "email" | "number" | "password" | "url";
  required?: boolean;
  hint?: string;
  placeholder?: string;
  className?: string;
  transform?: (value: string) => string;
  inputMode?: "text" | "numeric" | "tel";
  maxLength?: number;
}) {
  const value = String(c.draft[name] ?? "");
  return (
    <Field
      label={label}
      required={required}
      error={c.errors[name]}
      hint={hint}
      className={className}
    >
      {c.editing ? (
        <Input
          type={type}
          step={type === "number" ? "any" : undefined}
          inputMode={inputMode}
          maxLength={maxLength}
          autoComplete={type === "password" ? "new-password" : "off"}
          value={value}
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={Boolean(c.errors[name])}
          onChange={(ev) =>
            c.set(
              name,
              transform ? transform(ev.target.value) : ev.target.value,
            )
          }
        />
      ) : (
        <ReadOnlyValue
          label={label}
          value={type === "password" && value ? "••••••••" : value}
        />
      )}
    </Field>
  );
}

function TextAreaField({
  c,
  name,
  label,
  required,
  rows = 6,
}: {
  c: Ctx;
  name: string;
  label: string;
  required?: boolean;
  rows?: number;
}) {
  return (
    <Field
      label={label}
      required={required}
      error={c.errors[name]}
      className="sm:col-span-2"
    >
      {c.editing ? (
        <Textarea
          rows={rows}
          value={String(c.draft[name] ?? "")}
          aria-label={label}
          aria-invalid={Boolean(c.errors[name])}
          onChange={(ev) => c.set(name, ev.target.value)}
        />
      ) : (
        <ReadOnlyValue
          label={label}
          value={String(c.draft[name] ?? "")}
          multiline
        />
      )}
    </Field>
  );
}

function SwitchField({
  c,
  name,
  label,
  hint,
}: {
  c: Ctx;
  name: string;
  label: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      </div>
      {c.editing ? (
        <Switch
          checked={c.draft[name] === true}
          onCheckedChange={(v) => c.set(name, v)}
          aria-label={label}
        />
      ) : (
        <span className="text-foreground text-sm font-medium">
          {c.draft[name] === true ? "Enabled" : "Disabled"}
        </span>
      )}
    </div>
  );
}

function SelectField({
  c,
  name,
  label,
  options,
  required,
  hint,
}: {
  c: Ctx;
  name: string;
  label: string;
  options: string[];
  required?: boolean;
  hint?: string;
}) {
  return (
    <Field label={label} required={required} error={c.errors[name]} hint={hint}>
      {c.editing ? (
        <SelectBox
          aria-label={label}
          value={String(c.draft[name] ?? "")}
          onChange={(v) => c.set(name, v)}
          options={options}
          invalid={Boolean(c.errors[name])}
        />
      ) : (
        <ReadOnlyValue label={label} value={String(c.draft[name] ?? "")} />
      )}
    </Field>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <Field label={label}>
      <ReadOnlyValue label={label} value={value} />
    </Field>
  );
}

function ReadOnlyValue({
  label,
  value,
  multiline = false,
}: {
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <div
      aria-label={`${label}: ${value || "Not configured"}`}
      className={`text-foreground min-h-9 rounded-md px-3 py-2 text-sm break-words transition-colors ${multiline ? "min-h-24 whitespace-pre-wrap" : ""}`}
    >
      {value || <span className="text-muted-foreground">Not configured</span>}
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <div className="bg-muted text-muted-foreground rounded-lg p-3 text-xs sm:col-span-2">
      {children}
    </div>
  );
}

/** Reads a chosen file into a data URL, enforcing the allowed types and size. */
function readFile(
  file: File,
  accept: RegExp,
  typeMessage: string,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!accept.test(file.name.toLowerCase()))
      return reject(new Error(typeMessage));
    if (file.size > MAX_FILE_BYTES)
      return reject(new Error("File is too large. Choose a file under 1 MB."));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

/* -------------------------------------------------------------------------- */
/*  GP-06 test email (simulated)                                              */
/* -------------------------------------------------------------------------- */

function SmtpTest({ dirty, saved }: { dirty: boolean; saved: StoreSettings }) {
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  function send() {
    if (dirty) {
      setResult({
        ok: false,
        message: "Save the SMTP settings before sending a test email.",
      });
      return;
    }
    if (!EMAIL.test(saved.testRecipientEmail)) {
      setResult({
        ok: false,
        message: "Enter and save a valid Test Recipient Email first.",
      });
      return;
    }
    if (
      !saved.smtpHost ||
      !saved.smtpUsername ||
      !saved.smtpPassword ||
      !saved.senderEmail
    ) {
      setResult({
        ok: false,
        message: "SMTP settings are incomplete. Complete and save them first.",
      });
      return;
    }
    setResult({
      ok: true,
      message: `Test email to ${saved.testRecipientEmail} succeeded (simulated: this frontend preview does not send real email).`,
    });
  }

  return (
    <div className="space-y-2 sm:col-span-2">
      <Button type="button" variant="outline" onClick={send}>
        <SendIcon /> Send Test Email
      </Button>
      {result ? (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm ${result.ok ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-destructive/10 text-destructive"}`}
        >
          {result.message}
        </p>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Form definitions                                                          */
/* -------------------------------------------------------------------------- */

const yy = String(new Date().getFullYear() % 100).padStart(2, "0");
const pad = (n: number) => String(n).padStart(4, "0");

const SECTIONS: SectionDef[] = [
  {
    id: "GP-01",
    tab: "General",
    title: "General Configuration",
    description:
      "Store information, support details and the maximum order quantity.",
    keys: ["storeName", "supportEmail", "supportPhone", "maxOrderQuantity"],
    validate: (d) => {
      const e: Errors = {};
      requireText(e, d, "storeName", "Store Name");
      requireEmail(e, d, "supportEmail", "Support Email");
      requireTenDigitPhone(e, d, "supportPhone", "Support Phone");
      requireWhole(e, d, "maxOrderQuantity", "Max Order Quantity");
      return e;
    },
    toChanges: (d) => ({
      storeName: str(d, "storeName"),
      supportEmail: str(d, "supportEmail"),
      supportPhone: str(d, "supportPhone"),
      maxOrderQuantity: num(d, "maxOrderQuantity"),
    }),
    render: (c) => (
      <>
        <TextField c={c} name="storeName" label="Store Name" required />
        <TextField
          c={c}
          name="supportEmail"
          label="Support Email"
          type="email"
          required
        />
        <TextField
          c={c}
          name="supportPhone"
          label="Support Phone"
          required
          inputMode="numeric"
          maxLength={10}
          transform={sanitizeMobileNumber}
          placeholder="10-digit phone number"
          hint="Numbers only, exactly 10 digits."
        />
        <TextField
          c={c}
          name="maxOrderQuantity"
          label="Max Order Quantity"
          type="number"
          required
          hint="Maximum quantity of a single product a customer can buy in one order."
        />
      </>
    ),
  },
  {
    id: "GP-02",
    tab: "Pricing",
    title: "Pricing Configuration",
    description:
      "Margin percentage used for automatic selling-price calculation.",
    keys: ["pricingMarginPercent"],
    validate: (d) => {
      const e: Errors = {};
      requireDecimal(e, d, "pricingMarginPercent", "Margin Percentage");
      return e;
    },
    toChanges: (d) => ({
      pricingMarginPercent: num(d, "pricingMarginPercent"),
    }),
    render: (c) => {
      const margin = isNumber(str(c.draft, "pricingMarginPercent"))
        ? Number(str(c.draft, "pricingMarginPercent"))
        : 0;
      const wabc = (10 * 100 + 10 * 120) / 20;
      return (
        <>
          <TextField
            c={c}
            name="pricingMarginPercent"
            label="Margin Percentage (%)"
            type="number"
            required
          />
          <Note>
            <p className="text-foreground mb-1 font-medium">
              Selling price calculation
            </p>
            <p>Step 1 – WABC = ((Qe × Ce) + (Qn × Cn)) / (Qe + Qn)</p>
            <p>Step 2 – Selling Price = WABC × (1 + Margin % / 100)</p>
            <p className="mt-2">
              Example: existing 10 × ₹100 and new 10 × ₹120 give WABC ₹{wabc}.
              At the entered margin of {margin}% the selling price is ₹
              {(wabc * (1 + margin / 100)).toFixed(2)}.
            </p>
          </Note>
        </>
      );
    },
  },
  {
    id: "GP-03",
    tab: "GST / Tax",
    title: "GST / Tax Configuration",
    description:
      "Enable or disable GST, set the GST rate and the organization GSTIN.",
    keys: ["gstEnabled", "gstPercent", "organizationGstin"],
    validate: (d) => {
      const e: Errors = {};
      requireGstin(e, d, "organizationGstin", "GST Number");
      if (flag(d, "gstEnabled")) {
        requireDecimal(e, d, "gstPercent", "GST Rate", 100);
      }
      return e;
    },
    toChanges: (d) => ({
      gstEnabled: flag(d, "gstEnabled"),
      gstPercent: isNumber(str(d, "gstPercent")) ? num(d, "gstPercent") : 0,
      organizationGstin: normalizeGstin(str(d, "organizationGstin")),
    }),
    render: (c) => {
      const on = flag(c.draft, "gstEnabled");
      return (
        <>
          <SwitchField
            c={c}
            name="gstEnabled"
            label="Enable GST"
            hint="GST is calculated only when this is enabled."
          />
          <TextField
            c={c}
            name="organizationGstin"
            label="GST Number"
            required
            maxLength={15}
            transform={normalizeGstin}
            placeholder="33AAFCG1234L1Z5"
            hint="15-character Indian GSTIN. State code is used to decide CGST + SGST or IGST."
          />
          {on ? (
            <TextField
              c={c}
              name="gstPercent"
              label="GST Rate (%)"
              type="number"
              required
              hint="Within the store's own state this rate is shown as CGST + SGST (half each); for other states it is charged as IGST."
            />
          ) : null}
        </>
      );
    },
  },
  {
    id: "GP-04",
    tab: "Delivery",
    title: "Delivery Configuration",
    description:
      "Pickup location and delivery charge settings.",
    keys: [
      "pickupLocation",
      "pickupPincode",
      "manualBaseCharge",
      "freeDeliveryEnabled",
      "freeShippingAbove",
    ],
    validate: (d) => {
      const e: Errors = {};
      requireText(e, d, "pickupLocation", "Pickup Location");
      if (str(d, "pickupPincode") === "")
        e.pickupPincode = "Pickup PIN Code is required.";
      else if (!/^\d{6}$/.test(str(d, "pickupPincode")))
        e.pickupPincode = "Enter a valid 6-digit PIN code.";
      if (str(d, "manualBaseCharge") !== "")
        requireDecimal(e, d, "manualBaseCharge", "Delivery Charge");
      if (flag(d, "freeDeliveryEnabled")) {
        requireDecimal(e, d, "freeShippingAbove", "Free Delivery Above");
      }
      return e;
    },
    toChanges: (d) => ({
      pickupLocation: str(d, "pickupLocation"),
      pickupPincode: str(d, "pickupPincode"),
      manualBaseCharge: isNumber(str(d, "manualBaseCharge"))
        ? num(d, "manualBaseCharge")
        : 0,
      freeDeliveryEnabled: flag(d, "freeDeliveryEnabled"),
      freeShippingAbove: isNumber(str(d, "freeShippingAbove"))
        ? num(d, "freeShippingAbove")
        : 0,
    }),
    render: (c) => {
      return (
        <>
          <TextField
            c={c}
            name="pickupLocation"
            label="Pickup Location"
            required
          />
          <TextField
            c={c}
            name="pickupPincode"
            label="Pickup PIN Code"
            required
          />
          <ReadOnlyField
            label="Delivery Calculation"
            value="Calculated from product weight, dimensions and the client-provided formula"
          />
          <div className="hidden sm:block" />
          <TextField
            c={c}
            name="manualBaseCharge"
            label="Delivery Charge (₹)"
            type="number"
            hint="Fixed charge, where applicable."
          />
          <Note>
            The final weight/dimension-based formula is to be provided by the
            client. The fixed-charge and free-delivery settings must be
            reconciled with that formula to avoid conflicting charges. The
            Administrator enters the AWB number against each order.
          </Note>
          <SwitchField
            c={c}
            name="freeDeliveryEnabled"
            label="Enable Free Delivery"
            hint="Free delivery is applied only when this is enabled."
          />
          {flag(c.draft, "freeDeliveryEnabled") ? (
            <TextField
              c={c}
              name="freeShippingAbove"
              label="Free Delivery Above (₹)"
              type="number"
              required
              hint="Order value threshold for free delivery."
            />
          ) : null}
        </>
      );
    },
  },
  {
    id: "GP-05",
    tab: "Payment Gateway",
    title: "Payment Gateway Configuration",
    description: "Razorpay credentials used for customer payments.",
    keys: ["currency", "razorpayEnabled", "razorpayKeyId", "razorpayKeySecret"],
    validate: (d) => {
      const e: Errors = {};
      requireText(e, d, "currency", "Currency");
      if (flag(d, "razorpayEnabled")) {
        requireText(e, d, "razorpayKeyId", "Key ID");
        requireText(e, d, "razorpayKeySecret", "Key Secret");
      }
      return e;
    },
    toChanges: (d) => ({
      currency: str(d, "currency"),
      razorpayEnabled: flag(d, "razorpayEnabled"),
      razorpayKeyId: str(d, "razorpayKeyId"),
      razorpayKeySecret: str(d, "razorpayKeySecret"),
    }),
    render: (c) => (
      <>
        <SelectField
          c={c}
          name="currency"
          label="Currency"
          options={["INR"]}
          required
        />
        <div className="hidden sm:block" />
        <SwitchField
          c={c}
          name="razorpayEnabled"
          label="Enable Razorpay"
          hint="Razorpay is active only when this is enabled."
        />
        {flag(c.draft, "razorpayEnabled") ? (
          <>
            <TextField c={c} name="razorpayKeyId" label="Key ID" required />
            <TextField
              c={c}
              name="razorpayKeySecret"
              label="Key Secret"
              type="password"
              required
            />
            <Note>
              The secret is masked here and kept in this browser only in this
              frontend preview.
            </Note>
          </>
        ) : null}
      </>
    ),
  },
  {
    id: "GP-06",
    tab: "Email / SMTP",
    title: "Email / SMTP Configuration",
    description: "Outgoing system email settings.",
    keys: [
      "senderEmail",
      "senderName",
      "smtpHost",
      "smtpPort",
      "smtpUsername",
      "smtpPassword",
      "smtpUseSsl",
      "testRecipientEmail",
    ],
    validate: (d) => {
      const e: Errors = {};
      requireEmail(e, d, "senderEmail", "Sender Email Address");
      requireText(e, d, "senderName", "Sender Name");
      requireText(e, d, "smtpHost", "SMTP Host");
      requireWhole(e, d, "smtpPort", "SMTP Port", 1, 65535);
      requireText(e, d, "smtpUsername", "SMTP Username / Email");
      requireText(e, d, "smtpPassword", "SMTP / App Password");
      if (
        str(d, "testRecipientEmail") !== "" &&
        !EMAIL.test(str(d, "testRecipientEmail"))
      ) {
        e.testRecipientEmail = "Enter a valid email address.";
      }
      return e;
    },
    toChanges: (d) => ({
      senderEmail: str(d, "senderEmail"),
      senderName: str(d, "senderName"),
      smtpHost: str(d, "smtpHost"),
      smtpPort: num(d, "smtpPort"),
      smtpUsername: str(d, "smtpUsername"),
      smtpPassword: str(d, "smtpPassword"),
      smtpUseSsl: flag(d, "smtpUseSsl"),
      testRecipientEmail: str(d, "testRecipientEmail"),
    }),
    render: (c, saved) => (
      <>
        <TextField
          c={c}
          name="senderEmail"
          label="Sender Email Address"
          type="email"
          required
        />
        <TextField c={c} name="senderName" label="Sender Name" required />
        <TextField c={c} name="smtpHost" label="SMTP Host" required />
        <TextField
          c={c}
          name="smtpPort"
          label="SMTP Port"
          type="number"
          required
        />
        <TextField
          c={c}
          name="smtpUsername"
          label="SMTP Username / Email"
          required
        />
        <TextField
          c={c}
          name="smtpPassword"
          label="SMTP / App Password"
          type="password"
          required
        />
        <SwitchField c={c} name="smtpUseSsl" label="Use SSL" />
        <TextField
          c={c}
          name="testRecipientEmail"
          label="Test Recipient Email"
          type="email"
          hint="Used by Send Test Email."
        />
        <SmtpTest dirty={c.dirty} saved={saved} />
      </>
    ),
  },
  {
    id: "GP-07",
    tab: "Order & Invoice No.",
    title: "Order & Invoice Number Configuration",
    description:
      "Starting sequence numbers for sales orders and invoices. The two sequences are independent.",
    keys: ["orderStartSequence", "invoiceStartSequence"],
    // Duplicate-number protection needs the existing documents, so it runs in the section wrapper.
    validate: (d) => {
      const e: Errors = {};
      requireWhole(
        e,
        d,
        "orderStartSequence",
        "Order Starting Sequence",
        1,
        9999,
      );
      requireWhole(
        e,
        d,
        "invoiceStartSequence",
        "Invoice Starting Sequence",
        1,
        9999,
      );
      return e;
    },
    toChanges: (d) => ({
      orderStartSequence: num(d, "orderStartSequence"),
      invoiceStartSequence: num(d, "invoiceStartSequence"),
    }),
    render: (c) => {
      const o = isWhole(str(c.draft, "orderStartSequence"))
        ? Number(str(c.draft, "orderStartSequence"))
        : 1;
      const i = isWhole(str(c.draft, "invoiceStartSequence"))
        ? Number(str(c.draft, "invoiceStartSequence"))
        : 1;
      return (
        <>
          <ReadOnlyField label="Order Number Prefix" value="SO" />
          <TextField
            c={c}
            name="orderStartSequence"
            label="Order Starting Sequence"
            type="number"
            required
          />
          <ReadOnlyField label="Invoice Number Prefix" value="INV" />
          <TextField
            c={c}
            name="invoiceStartSequence"
            label="Invoice Starting Sequence"
            type="number"
            required
          />
          <ReadOnlyField label="Numbering Year" value={yy} />
          <div className="hidden sm:block" />
          <Note>
            <p className="text-foreground mb-1 font-medium">
              Number format (sequence resets every calendar year, January to
              December)
            </p>
            <p>Sales Order: SOYY-0001 → next number {`SO${yy}-${pad(o)}`}</p>
            <p>Invoice: INVYY-0001 → next number {`INV${yy}-${pad(i)}`}</p>
            <p className="mt-1">
              Generated numbers are unique and cannot be edited.
            </p>
          </Note>
        </>
      );
    },
  },
  // {
  //   id: "GP-08",
  //   tab: "Invoice Email",
  //   title: "Invoice Email Configuration",
  //   description: "Email content used when sending generated invoices to customers.",
  //   keys: ["invoiceEmailSubject", "invoiceEmailBody"],
  //   validate: (d) => {
  //     const e: Errors = {};
  //     requireText(e, d, "invoiceEmailSubject", "Invoice Email Subject");
  //     requireText(e, d, "invoiceEmailBody", "Invoice Email Body");
  //     return e;
  //   },
  //   toChanges: (d) => ({
  //     invoiceEmailSubject: str(d, "invoiceEmailSubject"),
  //     invoiceEmailBody: String(d.invoiceEmailBody ?? "").trim(),
  //   }),
  //   render: (c, saved) => (
  //     <>
  //       <TextField c={c} name="invoiceEmailSubject" label="Invoice Email Subject" required className="sm:col-span-2" />
  //       <TextAreaField c={c} name="invoiceEmailBody" label="Invoice Email Body" required rows={8} />
  //       <InvoiceEmailPreview subject={str(c.draft, "invoiceEmailSubject")} body={String(c.draft.invoiceEmailBody ?? "")} smtpIssue={smtpProblem(saved)} />
  //     </>
  //   ),
  // },
  {
    id: "GP-09",
    tab: "Terms & Conditions",
    title: "Terms & Conditions Configuration",
    description: "How the Terms & Conditions content is provided to customers.",
    keys: [
      "termsSource",
      "termsText",
      "termsFileName",
      "termsFileData",
      "termsUrl",
    ],
    validate: (d) => {
      const e: Errors = {};
      const source = str(d, "termsSource");
      if (source === "Write Text")
        requireText(e, d, "termsText", "Terms & Conditions Text");
      else if (source === "Upload File") {
        if (str(d, "termsFileName") === "")
          e.termsFileData = "Terms & Conditions File is required.";
      } else if (source === "External URL") {
        const v = str(d, "termsUrl");
        if (v === "") e.termsUrl = "External URL is required.";
        else if (!/^https?:\/\/\S+$/i.test(v))
          e.termsUrl = "Enter a URL starting with http:// or https://";
      } else e.termsSource = "Terms & Conditions Source is required.";
      return e;
    },
    toChanges: (d) => ({
      termsSource: (["Write Text", "Upload File", "External URL"].includes(
        str(d, "termsSource"),
      )
        ? str(d, "termsSource")
        : "Write Text") as StoreSettings["termsSource"],
      termsText: String(d.termsText ?? "").trim(),
      termsFileName: str(d, "termsFileName"),
      termsFileData: String(d.termsFileData ?? ""),
      termsUrl: str(d, "termsUrl"),
    }),
    render: (c) => {
      const source = str(c.draft, "termsSource");
      async function pick(ev: ChangeEvent<HTMLInputElement>) {
        const file = ev.target.files?.[0];
        if (!file) return;
        try {
          const data = await readFile(
            file,
            /\.(pdf|doc|docx|txt)$/,
            "Choose a PDF, DOC, DOCX or TXT file.",
          );
          c.set("termsFileName", file.name);
          c.set("termsFileData", data);
        } catch (err) {
          c.setError(
            "termsFileData",
            err instanceof Error ? err.message : "Could not use that file.",
          );
        }
        ev.target.value = "";
      }
      return (
        <>
          <SelectField
            c={c}
            name="termsSource"
            label="Terms & Conditions Source"
            options={["Write Text", "Upload File", "External URL"]}
            required
          />
          <div className="hidden sm:block" />
          {source === "Write Text" ? (
            <TextAreaField
              c={c}
              name="termsText"
              label="Terms & Conditions Text"
              required
              rows={10}
            />
          ) : null}
          {source === "Upload File" ? (
            <Field
              label="Terms & Conditions File"
              required
              error={c.errors.termsFileData}
              hint="PDF, DOC, DOCX or TXT, up to 1 MB."
              className="sm:col-span-2"
            >
              <div className="flex flex-wrap items-center gap-3">
                {c.editing ? (
                  <label className="border-input hover:bg-accent inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium">
                    <UploadIcon className="size-4" />{" "}
                    {str(c.draft, "termsFileName")
                      ? "Replace file"
                      : "Upload file"}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      className="sr-only"
                      aria-label="Terms & Conditions File"
                      onChange={pick}
                    />
                  </label>
                ) : null}
                <span className="text-muted-foreground text-sm">
                  {str(c.draft, "termsFileName") || "No file chosen"}
                </span>
              </div>
            </Field>
          ) : null}
          {source === "External URL" ? (
            <TextField
              c={c}
              name="termsUrl"
              label="External URL"
              type="url"
              required
              className="sm:col-span-2"
              placeholder="https://"
            />
          ) : null}
        </>
      );
    },
  },
  {
    id: "GP-10",
    tab: "Training Image",
    title: "Training Portal Image Configuration",
    description:
      "The image displayed on the public Training Portal. Training programmes are managed separately.",
    keys: ["trainingImage"],
    validate: () => ({}),
    toChanges: (d) => ({ trainingImage: String(d.trainingImage ?? "") }),
    render: (c) => {
      const image = String(c.draft.trainingImage ?? "");
      async function pick(ev: ChangeEvent<HTMLInputElement>) {
        const file = ev.target.files?.[0];
        if (!file) return;
        try {
          c.set(
            "trainingImage",
            await readFile(
              file,
              /\.(png|jpe?g|webp|gif|svg)$/,
              "Choose a PNG, JPG, WEBP, GIF or SVG image.",
            ),
          );
        } catch (err) {
          c.setError(
            "trainingImage",
            err instanceof Error ? err.message : "Could not use that image.",
          );
        }
        ev.target.value = "";
      }
      return (
        <Field
          label="Training Portal Image"
          error={c.errors.trainingImage}
          hint="Optional. PNG, JPG, WEBP, GIF or SVG, up to 1 MB."
          className="sm:col-span-2"
        >
          <div className="space-y-3">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt="Training Portal"
                className="bg-muted max-h-56 rounded-lg border object-contain"
              />
            ) : (
              <p className="text-muted-foreground text-sm">
                No image configured.
              </p>
            )}
            {c.editing ? (
              <label className="border-input hover:bg-accent inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium">
                <UploadIcon className="size-4" />{" "}
                {image ? "Update image" : "Upload image"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label="Training Portal Image"
                  onChange={pick}
                />
              </label>
            ) : null}
          </div>
        </Field>
      );
    },
  },
];

/* -------------------------------------------------------------------------- */
/*  Section wrapper: view saved values, edit, validate, save                  */
/* -------------------------------------------------------------------------- */

function Section({
  def,
  saved,
  onSave,
}: {
  def: SectionDef;
  saved: StoreSettings;
  onSave: (changes: Partial<StoreSettings>) => void;
}) {
  const orders = useCollection(COLLECTIONS.orders).items;
  const invoices = useCollection(COLLECTIONS.invoices).items;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => initDraft(saved, def.keys));
  const [errors, setErrors] = useState<Errors>({});

  const dirty = useMemo(
    () => def.keys.some((k) => String(draft[k]) !== String(saved[k])),
    [def.keys, draft, saved],
  );

  const ctx: Ctx = {
    draft,
    errors,
    dirty,
    editing,
    set: (name, value) => {
      setDraft((cur) => ({ ...cur, [name]: value }));
      setErrors((cur) => {
        const { [name]: _removed, ...rest } = cur;
        return rest;
      });
    },
    setError: (name, message) =>
      setErrors((cur) => ({ ...cur, [name]: message })),
  };

  /** Highest number already issued for the current year, e.g. "SO26-0005" -> 5. */
  function highestIssued(numbers: string[], prefix: string): number {
    const re = new RegExp(`^${prefix}${yy}-(\\d+)$`);
    return numbers.reduce((max, n) => {
      const m = re.exec(n);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problems = def.validate(draft);
    if (def.id === "GP-07") {
      const o = highestIssued(
        orders.map((x) => x.id),
        "SO",
      );
      const i = highestIssued(
        invoices.map((x) => x.number),
        "INV",
      );
      if (
        !problems.orderStartSequence &&
        num(draft, "orderStartSequence") <= o
      ) {
        problems.orderStartSequence = `Must be greater than the highest issued number (SO${yy}-${pad(o)}) to avoid duplicates.`;
      }
      if (
        !problems.invoiceStartSequence &&
        num(draft, "invoiceStartSequence") <= i
      ) {
        problems.invoiceStartSequence = `Must be greater than the highest issued number (INV${yy}-${pad(i)}) to avoid duplicates.`;
      }
    }
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      toast.error("Please correct the highlighted fields.");
      return;
    }
    const changes = def.toChanges(draft);
    onSave(changes);
    setDraft(initDraft({ ...saved, ...changes }, def.keys));
    setEditing(false);
    setErrors({});
    toast.success(`${def.title} saved.`);
  }

  function startEditing() {
    setDraft(initDraft(saved, def.keys));
    setErrors({});
    setEditing(true);
  }

  function cancelEditing() {
    setDraft(initDraft(saved, def.keys));
    setErrors({});
    setEditing(false);
  }

  const formId = `global-parameters-${def.id}`;
  return (
    <Panel
      title={def.title}
      description={def.description}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {editing ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={cancelEditing}
              >
                Cancel
              </Button>
              <Button type="submit" form={formId} size="sm">
                <SaveIcon /> Save
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={startEditing}
              aria-label={`Edit ${def.title}`}
            >
              <PencilIcon /> Edit
            </Button>
          )}
        </div>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className={`grid gap-4 transition-all duration-200 ease-in-out sm:grid-cols-2 ${editing ? "translate-y-0 opacity-100" : "translate-y-0.5 opacity-95"}`}
      >
        {def.render(ctx, saved)}
      </form>
    </Panel>
  );
}

export function GlobalParametersWorkspace() {
  const [saved, set] = useSettings();
  const [tab, setTab] = useState("GP-01");
  const generalSections = SECTIONS.slice(0, 3);
  const selectedSections =
    tab === "GP-01"
      ? generalSections
      : [SECTIONS.find((s) => s.id === tab) ?? (SECTIONS[0] as SectionDef)];

  return (
    <div className="space-y-6">
      <PageHead
        title="Global Parameters / Configuration"
        description="Common business settings used across the platform. This is a frontend preview: values are stored in this browser only."
      />
      <TabBar
        tabs={[
          { value: "GP-01", label: "General" },
          ...SECTIONS.slice(3).map((s) => ({ value: s.id, label: s.tab })),
        ]}
        value={tab}
        onChange={setTab}
        className="scrollbar-thin overflow-y-hidden pb-px"
      />
      <div className="space-y-6">
        {selectedSections.map((section) => (
          <Section key={section.id} def={section} saved={saved} onSave={set} />
        ))}
      </div>
    </div>
  );
}
