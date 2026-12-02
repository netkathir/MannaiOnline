"use client";

import { PageHead } from "@/components/admin/kit";
import { TrainingConfigurationWorkspace } from "@/components/admin/training-configuration-workspace";

export default function TrainingPage() {
  return (
    <div className="space-y-6">
      <PageHead title="Demos & Workshops" description="Manage the Demos & Workshops page banner and the in-store demos and workshops." />
      <TrainingConfigurationWorkspace />
    </div>
  );
}
