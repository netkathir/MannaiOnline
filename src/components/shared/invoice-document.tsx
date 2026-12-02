"use client";

import { DownloadIcon, PrinterIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/store/logo";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/hooks/use-collection";
import { formatDate, inr } from "@/lib/frontend-services/calc";
import { downloadInvoicePdf, invoiceTotals } from "@/lib/invoice-pdf";
import type { Invoice, Order } from "@/types/commerce";

/** Printable GST invoice generated entirely in the browser. */
export function InvoiceDocument({ invoice, order }: { invoice: Invoice; order: Order }) {
  const [settings] = useSettings();
  const [preparing, setPreparing] = useState(false);

  async function download() {
    setPreparing(true);
    try {
      await downloadInvoicePdf(invoice, order, settings);
    } catch {
      toast.error("Could not create the PDF. Please try again.");
    } finally {
      setPreparing(false);
    }
  }

  async function print() {
    // Open synchronously from the click so the browser allows the PDF tab.
    const printWindow = window.open("about:blank", "_blank");
    if (!printWindow) {
      toast.error("Allow pop-ups to print the invoice.");
      return;
    }
    setPreparing(true);
    try {
      await downloadInvoicePdf(invoice, order, settings, printWindow);
    } catch {
      printWindow.close();
      toast.error("Could not prepare the invoice for printing. Please try again.");
    } finally {
      setPreparing(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        <Button variant="outline" onClick={download} disabled={preparing}>
          <DownloadIcon /> {preparing ? "Preparing..." : "Download PDF"}
        </Button>
        <Button onClick={print} disabled={preparing}>
          <PrinterIcon /> Print / Save PDF
        </Button>
      </div>
      <article className="bg-card text-card-foreground mx-auto max-w-3xl rounded-xl border p-8 shadow-sm print:border-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
          <div>
            <Logo className="mb-2 h-auto w-[50mm]" />
            <h2 className="font-display text-xl font-semibold">{settings.organizationName}</h2>
            <p className="text-muted-foreground mt-1 max-w-xs text-sm">{settings.organizationAddress}</p>
            <p className="text-muted-foreground text-sm">GSTIN: {settings.organizationGstin}</p>
          </div>
          <div className="text-right text-sm sm:pt-[23mm]">
            <p className="text-lg font-semibold tracking-wide uppercase">Tax Invoice{invoice.status === "Void" ? " (Void)" : ""}</p>
            <p>No: {invoice.number}</p>
            <p>Date: {formatDate(invoice.issuedAt)}</p>
            <p>Order: {order.id}</p>
          </div>
        </header>
        <section className="grid gap-6 py-5 text-sm sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground text-xs font-semibold uppercase">Billed to</p>
            <p className="font-medium">{order.billingAddress.fullName}</p>
            <p>{order.billingAddress.line1}</p>
            <p>
              {order.billingAddress.city}, {order.billingAddress.state} - {order.billingAddress.pincode}
            </p>
            <p>Email: {order.customerEmail}</p>
            <p>Phone: {order.billingAddress.phone || "-"}</p>
          </div>
          <div className="text-left">
            <p className="text-muted-foreground text-xs font-semibold uppercase">Shipped to</p>
            <p className="font-medium">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.line1}</p>
            <p>
              {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
            </p>
            <p>Email: {order.customerEmail}</p>
            <p>Phone: {order.shippingAddress.phone || "-"}</p>
          </div>
        </section>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2 font-semibold">Item</th>
              <th className="py-2 text-right font-semibold">Rate</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.productId} className="border-b">
                <td className="py-2">
                  {i.name}
                  <span className="text-muted-foreground block text-xs">{i.sku}</span>
                </td>
                <td className="py-2 text-right tabular-nums">{inr(i.price)}</td>
                <td className="py-2 text-right tabular-nums">{i.qty}</td>
                <td className="py-2 text-right tabular-nums">{inr(i.price * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="mt-4 ml-auto w-[80mm] max-w-full space-y-1.5 text-sm">
          {invoiceTotals(order, inr).map(([label, value, detail]) => (
            <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3">
              <dt>{label}</dt>
              <dd className="justify-self-end tabular-nums">{value}</dd>
              {detail ? (
                <dd className="col-span-2 -mt-1 text-xs leading-4 text-slate-500">{detail}</dd>
              ) : null}
            </div>
          ))}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="justify-self-end tabular-nums">{inr(order.total)}</dd>
          </div>
        </dl>
        <footer className="text-muted-foreground mt-8 border-t pt-4 text-xs">
          <p>Payment: {order.paymentStatus} via {order.paymentMethod} ({order.transactionId})</p>
          <p className="mt-1">{settings.invoiceFooter}</p>
        </footer>
      </article>
    </div>
  );
}
