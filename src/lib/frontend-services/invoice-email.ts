import type { Invoice, InvoiceEmail, Order, StoreSettings } from "@/types/commerce";

import { inr } from "./calc";

/**
 * Invoice email (Global Parameters GP-08), frontend simulation.
 *
 * GP-INV-02..05: after payment is confirmed the invoice is emailed to the
 * customer's registered address, using the configured subject and body, with
 * the invoice attached, through the configured Email / SMTP settings.
 *
 * No email can leave the browser, so "sending" only records the message in an
 * outbox the Administrator can review. A real backend replaces this step.
 */

export const INVOICE_EMAIL_PLACEHOLDERS: { token: string; meaning: string }[] = [
  { token: "{{customerName}}", meaning: "Customer name" },
  { token: "{{invoiceNumber}}", meaning: "Invoice number" },
  { token: "{{orderId}}", meaning: "Order number" },
  { token: "{{amount}}", meaning: "Invoice total" },
  { token: "{{storeName}}", meaning: "Store name" },
];

export function renderInvoiceTemplate(
  template: string,
  vars: { customerName: string; invoiceNumber: string; orderId: string; amount: string; storeName: string },
): string {
  return template.replace(/\{\{\s*(customerName|invoiceNumber|orderId|amount|storeName)\s*\}\}/g, (_m, key: keyof typeof vars) => vars[key]);
}

/** GP-INV-05: the Email / SMTP form must be filled in before an email can go out. */
export function smtpProblem(settings: StoreSettings): string {
  if (!settings.senderEmail?.trim()) return "Sender email is not configured (Global Parameters → Email / SMTP).";
  if (!settings.smtpHost?.trim() || !settings.smtpPort) return "SMTP host and port are not configured (Global Parameters → Email / SMTP).";
  return "";
}

export function buildInvoiceEmail(invoice: Invoice, order: Order, settings: StoreSettings): Omit<InvoiceEmail, "id"> {
  const vars = {
    customerName: order.customerName,
    invoiceNumber: invoice.number,
    orderId: order.id,
    amount: inr(order.total),
    storeName: settings.storeName,
  };
  const problem = smtpProblem(settings);
  return {
    invoiceId: invoice.id,
    invoiceNumber: invoice.number,
    orderId: order.id,
    to: order.customerEmail,
    from: settings.senderEmail ?? "",
    subject: renderInvoiceTemplate(settings.invoiceEmailSubject, vars),
    body: renderInvoiceTemplate(settings.invoiceEmailBody, vars),
    attachment: `${invoice.number}.html`,
    status: problem ? "Not sent" : "Simulated send",
    reason: problem,
    createdAt: new Date().toISOString(),
  };
}
