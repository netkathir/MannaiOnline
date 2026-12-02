"use client";

import { EnquiryManager } from "@/components/admin/enquiry-manager";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { QuotationRequest } from "@/types/commerce";

export default function QuotationRequestsPage() {
  return (
    <EnquiryManager<QuotationRequest>
      title="Quotation Requests"
      singular="Quotation"
      description="Receive, review and manage quotation enquiries for unavailable products."
      collection={COLLECTIONS.quotations}
      heading={(r) => r.productName}
      subheading={(r) => `Qty ${r.quantity}`}
      extraColumns={[{ id: "qty", header: "Qty", cell: (r) => r.quantity }]}
      sections={(r) => [
        { label: "Product", value: r.productName },
        { label: "Quantity", value: String(r.quantity) },
        { label: "Requirements", value: r.requirements },
      ]}
      externalNote="Sourcing, quotation preparation, negotiation and payment are handled outside this application. A quotation request does not become an order."
    />
  );
}
