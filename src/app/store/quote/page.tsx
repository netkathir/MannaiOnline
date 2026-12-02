"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Quote } from "lucide-react";

import { PortalForm } from "@/components/store/portal-form";
import { PortalShell } from "@/components/store/portal-shell";
import { RequireCustomer } from "@/components/store/require-customer";
import { useAuth } from "@/components/store/auth-context";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS, nowIso } from "@/lib/frontend-services/collections";

function QuoteForm() {
  const { customer } = useAuth();
  const params = useSearchParams();
  const { items: products } = useCollection(COLLECTIONS.products);
  const store = useCollection(COLLECTIONS.quotations);
  const productIdParam = params.get("productId") ?? "";
  const productParam = params.get("product") ?? "";
  // Prefer the saved record so the name always comes from the product itself.
  const selected =
    products.find((p) => p.id === productIdParam) ??
    products.find((p) => p.name === productParam);
  const productId = selected?.id ?? productIdParam;
  const productName = selected?.name ?? productParam;

  return (
    <PortalShell
      title="Request a Quote"
      subtitle="Need appliances or furniture in bulk, or an item that is out of stock? Tell us how many you need and we'll get back with our best price."
    >
      <PortalForm
        key={`${productId}|${productName}|${customer?.id ?? "guest"}`}
        formId="quote-form"
        icon={<Quote className="text-primary size-8" />}
        submitLabel="Submit quote request"
        initial={{
          productName,
          quantity: 1,
          name: customer?.name ?? "",
          email: customer?.email ?? "",
          phone: customer?.phone ?? "",
        }}
        fields={[
          {
            name: "productName",
            label: "Product",
            type: "text",
            required: true,
            readOnly: true,
            wide: true,
            hint: "Selected from the product you chose. This field cannot be changed.",
          },
          {
            name: "quantity",
            label: "Quantity",
            type: "number",
            required: true,
            min: 1,
            step: 1,
          },
          { name: "name", label: "Your name", type: "text", required: true },
          { name: "email", label: "Email", type: "email", required: true },
          { name: "phone", label: "Phone", type: "tel", required: true },
          {
            name: "requirements",
            label: "Requirements / message",
            type: "textarea",
            placeholder: "Model, colour, capacity, delivery date, installation needs…",
          },
        ]}
        onSubmit={(v) =>
          store.create("QTN-", {
            productId: productId || undefined,
            productName,
            quantity: Number(v.quantity),
            requirements: String(v.requirements),
            name: String(v.name),
            email: String(v.email),
            phone: String(v.phone),
            status: "New",
            adminNotes: "",
            createdAt: nowIso(),
          }).id
        }
        successTitle="Quote request received"
        successText="We'll review your request and reply by email. Quotation, payment and fulfilment happen outside this website."
      />
    </PortalShell>
  );
}

export default function QuotePage() {
  return (
    <RequireCustomer>
      <Suspense>
        <QuoteForm />
      </Suspense>
    </RequireCustomer>
  );
}
