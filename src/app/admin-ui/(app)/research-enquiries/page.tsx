"use client";

import { AttachmentList } from "@/components/admin/attachment-list";
import { EnquiryManager } from "@/components/admin/enquiry-manager";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { ResearchEnquiry } from "@/types/commerce";

export default function ResearchEnquiriesPage() {
  return (
    <EnquiryManager<ResearchEnquiry>
      title="Home Consultations"
      singular="Consultation request"
      description="Receive and review home planning consultation requests and maintain their administrative status."
      collection={COLLECTIONS.research}
      totalLabel="Total Submissions"
      heading={(r) => r.title}
      subheading={(r) => r.description}
      sections={(r) => [
        { label: "Requirement details", value: r.description },
        { label: "Support required", value: r.supportRequired },
        { label: "Supporting documents", value: <AttachmentList names={r.attachments} files={r.files} /> },
      ]}
      externalNote="Consultations, showroom visits and design advice take place outside this application."
    />
  );
}
