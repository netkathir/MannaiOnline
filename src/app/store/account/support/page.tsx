"use client";

import { LifeBuoy } from "lucide-react";

import { CustomerServiceCard } from "@/components/store/customer-service-card";
import { PortalForm } from "@/components/store/portal-form";
import { useAuth } from "@/components/store/auth-context";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS, nowIso } from "@/lib/frontend-services/collections";

export default function CustomerSupportPage() {
  const { customer } = useAuth();
  const support = useCollection(COLLECTIONS.support);
  if (!customer) return null;

  return (
    <div className="space-y-5">
      <CustomerServiceCard showRequestLink={false} />
      <section
        className="rounded-lg border border-slate-200 bg-white p-6"
        aria-labelledby="support-request-heading"
      >
        <h1 id="support-request-heading" className="mb-1 text-xl font-bold">
          Help / Support Request
        </h1>
        <p className="mb-5 text-sm text-slate-600">
          Tell us what you need help with. Your request is saved and appears in
          our support queue.
        </p>
        <PortalForm
          key={customer.id}
          formId="account-support-form"
          icon={<LifeBuoy className="text-primary size-8" />}
          submitLabel="Submit support request"
          initial={{
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            priority: "Medium",
          }}
          fields={[
            {
              name: "subject",
              label: "Subject",
              type: "text",
              required: true,
              wide: true,
              placeholder: "Briefly describe your issue",
            },
            { name: "name", label: "Your name", type: "text", required: true },
            {
              name: "email",
              label: "Email address",
              type: "email",
              required: true,
            },
            {
              name: "phone",
              label: "Phone",
              type: "tel",
              required: true,
              digitsOnly: true,
              exactLength: 10,
              placeholder: "10-digit phone number",
            },
            {
              name: "priority",
              label: "Priority",
              type: "select",
              options: ["Low", "Medium", "High"],
            },
            {
              name: "message",
              label: "How can we help?",
              type: "textarea",
              required: true,
              wide: true,
              placeholder:
                "Include your order number if this is about an order.",
            },
          ]}
          onSubmit={(v) =>
            support.create("SUP-", {
              subject: String(v.subject),
              message: String(v.message),
              priority: (v.priority as "Low" | "Medium" | "High") || "Medium",
              name: String(v.name),
              email: String(v.email),
              phone: String(v.phone),
              status: "New",
              adminNotes: "",
              createdAt: nowIso(),
            }).id
          }
          successTitle="Support request received"
          successText="Our team has your request and will contact you using the details you provided."
        />
      </section>
    </div>
  );
}
