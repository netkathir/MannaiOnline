"use client";

import { EnquiryManager } from "@/components/admin/enquiry-manager";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { SupportEnquiry } from "@/types/commerce";

export default function SupportEnquiriesPage() {
  return (
    <EnquiryManager<SupportEnquiry>
      title="Support Enquiries"
      singular="Support enquiry"
      description="Receive and review support requests and maintain their administrative status."
      collection={COLLECTIONS.support}
      totalLabel="Total Submissions"
      heading={(r) => r.subject}
      subheading={(r) => r.message}
      sections={(r) => [
        { label: "Subject", value: r.subject },
        { label: "Message", value: r.message },
      ]}
      externalNote="Technical assistance and any commercial follow-up take place outside this application."
    />
  );
}
