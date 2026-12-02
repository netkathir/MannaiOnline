"use client";

import Link from "next/link";
import { useState } from "react";
import { EyeIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";

import { DataGrid } from "@/components/admin/data-grid";
import { Field, PageHead, Pill, SelectBox } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { useCollection } from "@/hooks/use-collection";
import { generateInvoice } from "@/lib/frontend-services/actions";
import { formatDate, inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

export default function InvoicesPage() {
  const { items: invoices } = useCollection(COLLECTIONS.invoices);
  const { items: orders } = useCollection(COLLECTIONS.orders);
  const { items: emails } = useCollection(COLLECTIONS.invoiceEmails);
  const [open, setOpen] = useState(false);
  const [orderId, setOrderId] = useState("");
  const eligible = orders.filter((o) => o.orderStatus !== "Cancelled" && o.paymentStatus === "Paid" && !invoices.some((i) => i.orderId === o.id));

  return (
    <div className="space-y-6">
      <PageHead
        title="Invoices"
        description="Invoices generated for eligible (paid, not cancelled) orders using the configured invoice details, tax settings and numbering sequence."
        actions={
          <Button onClick={() => setOpen(true)}>
            <PlusIcon /> Generate invoice
          </Button>
        }
      />
      <DataGrid
        rows={invoices}
        getId={(i) => i.id}
        searchText={(i) => `${i.number} ${i.orderId} ${i.customerName}`}
        searchPlaceholder="Search invoice, order or customer..."
        defaultSort={{ id: "date", dir: "desc" }}
        filters={[{ id: "status", label: "Status", options: ["Issued", "Paid", "Void"], get: (i) => i.status }]}
        columns={[
          { id: "number", header: "Invoice", sortValue: (i) => i.number, cell: (i) => <span className="font-medium">{i.number}</span> },
          { id: "order", header: "Order", cell: (i) => i.orderId },
          { id: "customer", header: "Customer", hideBelow: "md", cell: (i) => i.customerName },
          { id: "date", header: "Issued", hideBelow: "md", sortValue: (i) => i.issuedAt, cell: (i) => formatDate(i.issuedAt) },
          { id: "status", header: "Status", cell: (i) => <Pill value={i.status} /> },
          { id: "email", header: "Invoice Email", hideBelow: "lg", cell: (i) => <span className="text-muted-foreground text-xs">{emails.find((e) => e.invoiceId === i.id)?.status ?? "-"}</span> },
          { id: "tax", header: "GST", hideBelow: "lg", align: "right", cell: (i) => <span className="tabular-nums">{inr(i.tax)}</span> },
          { id: "amount", header: "Amount", align: "right", sortValue: (i) => i.amount, cell: (i) => <span className="tabular-nums">{inr(i.amount)}</span> },
        ]}
        rowActions={(i) => (
          <Button asChild variant="ghost" size="icon" aria-label={`Preview ${i.number}`}>
            <Link href={`/admin-ui/invoices/${i.id}`}>
              <EyeIcon />
            </Link>
          </Button>
        )}
        emptyTitle="No invoices yet"
        emptyDescription="Generate an invoice for an order to see it here."
      />
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Generate invoice"
        description="Only paid orders without an invoice are eligible."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!orderId}
              onClick={() => {
                const r = generateInvoice(orderId);
                if (r.ok) {
                  toast.success(r.message);
                  setOpen(false);
                  setOrderId("");
                } else toast.error(r.message);
              }}
            >
              Generate
            </Button>
          </>
        }
      >
        <Field label="Order" required>
          <SelectBox
            value={orderId}
            onChange={setOrderId}
            options={eligible.map((o) => ({ value: o.id, label: `${o.id} - ${o.customerName} (${inr(o.total)})` }))}
            placeholder={eligible.length ? "Select an order" : "All eligible orders are invoiced"}
          />
        </Field>
      </FormDialog>
    </div>
  );
}
