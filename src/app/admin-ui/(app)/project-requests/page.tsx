"use client";

import { AttachmentList } from "@/components/admin/attachment-list";
import { EnquiryManager, PROJECT_STATUSES } from "@/components/admin/enquiry-manager";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { ProjectRequest } from "@/types/commerce";

export default function ProjectRequestsPage() {
  return (
    <EnquiryManager<ProjectRequest>
      title="Furnishing Projects"
      singular="Furnishing project"
      description="Receive, view, review and update home, office and bulk furnishing project requests."
      collection={COLLECTIONS.projectRequests}
      statuses={PROJECT_STATUSES}
      totalLabel="Total"
      notifyOnStatusChange={false}
      heading={(r) => r.title}
      subheading={(r) => r.institution}
      sections={(r) => [
        { label: "Organisation / customer type", value: r.institution },
        { label: "Project description", value: r.description },
        { label: "Required products", value: r.requirements },
        { label: "Supporting documents", value: <AttachmentList names={r.attachments} files={r.files} /> },
      ]}
      externalNote="Site visits, quotation, payment and delivery / installation take place outside this application. Only the request status and notes are tracked here."
    />
  );
}
