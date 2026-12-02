"use client";

import { toast } from "sonner";

import { RecordForm, type FieldDef } from "@/components/admin/record-form";
import { Button } from "@/components/ui/button";
import { updateShipment } from "@/lib/frontend-services/actions";
import type { Shipment } from "@/types/commerce";

const FIELDS: FieldDef[] = [
  { name: "courier", label: "Courier / provider", type: "text", required: true, placeholder: "DTDC Express" },
  { name: "awb", label: "AWB number", type: "text", required: true, placeholder: "AWB1234567890" },
  { name: "expectedDelivery", label: "Expected delivery", type: "date" },
  { name: "trackingUrl", label: "Tracking URL", type: "url", wide: true },
];

export function ShipmentForm({ orderId, shipment, formId, onSaved }: { orderId: string; shipment: Shipment; formId: string; onSaved?: () => void }) {
  return (
    <div className="space-y-4">
      <RecordForm
        key={`${orderId}-${shipment.awb}-${shipment.courier}`}
        formId={formId}
        fields={FIELDS}
        editing={false}
        initial={{ ...shipment, expectedDelivery: shipment.expectedDelivery.slice(0, 10) }}
        onSubmit={(values) => {
          const v = values as unknown as Shipment;
          const result = updateShipment(orderId, {
            ...v,
            expectedDelivery: v.expectedDelivery ? new Date(v.expectedDelivery).toISOString() : "",
          });
          if (result.ok) {
            toast.success(result.message);
            onSaved?.();
          } else toast.error(result.message);
        }}
      />
      <Button type="submit" form={formId}>
        Save shipment
      </Button>
    </div>
  );
}
