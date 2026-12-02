"use client";

import Link from "next/link";
import { use } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { DetailGrid, PageHead, Panel } from "@/components/admin/kit";
import { EmptyState } from "@/components/shared/empty-state";
import { InvoiceDocument } from "@/components/shared/invoice-document";
import { Button } from "@/components/ui/button";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

export default function InvoiceDetailPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = use(params);
  const { items: invoices } = useCollection(COLLECTIONS.invoices);
  const { items: orders } = useCollection(COLLECTIONS.orders);
  const { items: emails } = useCollection(COLLECTIONS.invoiceEmails);
  const invoice = invoices.find((i) => i.id === invoiceId);
  const order = invoice ? orders.find((o) => o.id === invoice.orderId) : undefined;
  const email = invoice ? emails.find((e) => e.invoiceId === invoice.id) : undefined;

  if (!invoice || !order) {
    return (
      <EmptyState
        title="Invoice not found"
        action={
          <Button asChild>
            <Link href="/admin-ui/invoices">Back to invoices</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHead
          title={`Invoice ${invoice.number}`}
          description={`For order ${order.id}`}
          actions={
            <Button asChild variant="outline">
              <Link href="/admin-ui/invoices">
                <ArrowLeftIcon /> Invoices
              </Link>
            </Button>
          }
        />
      </div>
      <div className="print:hidden">
        <Panel title="Invoice email" description="Sent to the customer's registered email with the configured subject and body.">
          {email ? (
            <div className="space-y-3">
              <DetailGrid
                items={[
                  { label: "Status", value: email.status },
                  { label: "To", value: email.to },
                  { label: "From", value: email.from || "-" },
                  { label: "Subject", value: email.subject },
                  { label: "Attachment", value: email.attachment },
                ]}
              />
              <div className="bg-muted/60 rounded-lg p-3 text-sm whitespace-pre-wrap">{email.body}</div>
              {email.reason ? <p className="text-xs text-amber-700">Not sent: {email.reason}</p> : null}
              <p className="text-muted-foreground text-xs">Frontend demo: the email is recorded here only. No email leaves the browser.</p>
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">No invoice email was recorded for this invoice.</p>
          )}
        </Panel>
      </div>
      <InvoiceDocument invoice={invoice} order={order} />
    </div>
  );
}
