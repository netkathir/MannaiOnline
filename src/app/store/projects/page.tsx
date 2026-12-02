"use client";

import { House } from "lucide-react";
import { toast } from "sonner";

import { PortalForm } from "@/components/store/portal-form";
import { PortalShell } from "@/components/store/portal-shell";
import { useAuth } from "@/components/store/auth-context";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS, nowIso, readCollection } from "@/lib/frontend-services/collections";

export default function ProjectsPage() {
  const { customer } = useAuth();
  const store = useCollection(COLLECTIONS.projectRequests);
  return (
    <PortalShell title="Home & Office Furnishing Projects" subtitle="Moving into a new home, setting up an office, or furnishing a hostel or rental flat? Share your requirements and our team will plan the right appliances and furniture with a special bulk price.">
      <PortalForm
        key={customer?.id ?? "guest"}
        formId="project-form"
        icon={<House className="text-primary size-8" />}
        submitLabel="Submit furnishing request"
        attachments
        initial={{ name: customer?.name ?? "", email: customer?.email ?? "", phone: customer?.phone ?? "" }}
        fields={[
          { name: "name", label: "Your name", type: "text", required: true },
          { name: "email", label: "Email", type: "email", required: true },
          { name: "phone", label: "Phone", type: "tel", required: true },
          { name: "institution", label: "Organisation / customer type", type: "text", required: true, placeholder: "e.g. Individual home, ABC Associates, Green Valley Hostel" },
          { name: "title", label: "Project title", type: "text", required: true, wide: true, placeholder: "e.g. New 3BHK flat - complete furnishing" },
          { name: "description", label: "Project description", type: "textarea", required: true, placeholder: "Rooms to furnish, move-in date, budget range, delivery location…" },
          { name: "requirements", label: "Required products", type: "textarea", required: true, placeholder: "e.g. 3-seater sofa, double door fridge, 2 queen beds, 1.5 ton AC" },
        ]}
        onSubmit={(v, files, stored) => {
          const record = {
            title: String(v.title), description: String(v.description), requirements: String(v.requirements), institution: String(v.institution),
            name: String(v.name), email: String(v.email), phone: String(v.phone), attachments: files, status: "New" as const, adminNotes: "", createdAt: nowIso(),
          };
          let created = store.create("PRJ-", { ...record, files: stored });
          // Browser storage is small: if the files did not fit, keep the request without their contents.
          if (stored.length > 0 && !readCollection(COLLECTIONS.projectRequests).some((r) => r.id === created.id)) {
            created = store.create("PRJ-", { ...record, files: [] });
            toast.warning("The files were too large to keep in this demo, so the request was saved without them.");
          }
          return created.id;
        }}
        successTitle="Furnishing request received"
        successText="Thank you! Our team will review your requirements and call you to plan a site visit or showroom appointment. Quotation, delivery and installation are handled outside this website."
      />
    </PortalShell>
  );
}
