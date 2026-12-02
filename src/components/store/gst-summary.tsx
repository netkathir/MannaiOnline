import { inr } from "@/lib/frontend-services/calc";
import type { Order } from "@/types/commerce";

/**
 * Customer-facing GST breakdown. The total always comes from the stored order
 * (or the live cart), while the component split is only a display of the tax
 * already calculated at placement time.
 */
export function GstSummary({
  type,
  tax,
  cgst,
  sgst,
  igst,
  className,
}: {
  type?: Order["taxType"];
  tax: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  className?: string;
}) {
  const total = Math.max(0, tax ?? 0);
  if (type === "None" || total === 0) return null;
  const gridClassName =
    className ??
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-2";

  if (type === "IGST") {
    return (
      <div className={gridClassName}>
        <dt className="text-slate-600">Total GST</dt>
        <dd className="justify-self-end whitespace-nowrap tabular-nums text-slate-900">
          {inr(total)}
        </dd>
        <dd className="col-span-2 text-xs text-slate-500">
          IGST: {inr(igst ?? total)}
        </dd>
      </div>
    );
  }

  // Legacy orders may not have a stored split; mirror the invoice fallback.
  const half = Math.round(total / 2);
  const cgstAmount = cgst ?? half;
  const sgstAmount = sgst ?? total - half;

  return (
    <div className={gridClassName}>
      <dt className="text-slate-600">Total GST</dt>
      <dd className="justify-self-end whitespace-nowrap tabular-nums text-slate-900">
        {inr(total)}
      </dd>
      <dd className="col-span-2 text-xs text-slate-500">
        CGST: {inr(cgstAmount)} | SGST: {inr(sgstAmount)}
      </dd>
    </div>
  );
}
