import { Pill } from "@/components/admin/kit";
import { formatDateTime, inr } from "@/lib/frontend-services/calc";
import { normalizeRefund, refundLabel } from "@/lib/frontend-services/refunds";
import type { Refund } from "@/types/commerce";

/** Refund status, references and timeline. `audit` adds who did what, for administrators. */
export function RefundDetails({ refund: raw, audit = false }: { refund: Refund; audit?: boolean }) {
  const refund = normalizeRefund(raw);
  const rows: [string, string][] = [
    ["Refund number", refund.id],
    ["Amount", inr(refund.amount)],
    ["Initiated", formatDateTime(refund.requestedAt)],
    ["Payment reference", refund.paymentTransactionId ?? ""],
    ["Refund reference", refund.gatewayRefundId ?? ""],
    ["Completed", refund.completedAt ? formatDateTime(refund.completedAt) : ""],
    ...(audit
      ? ([
          ["Reason", refund.reason],
          ["Gateway attempts", String(refund.attempts ?? 0)],
          ["Failure reason", refund.failureReason ?? ""],
        ] as [string, string][])
      : []),
  ];
  return (
    <div className="space-y-3 text-sm">
      <Pill value={refundLabel(refund.status)} />
      <dl className="space-y-1">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="opacity-70">{label}</dt>
              <dd className="text-right break-all">{value}</dd>
            </div>
          ))}
      </dl>
      {refund.history?.length ? (
        <ol aria-label="Refund history" className="space-y-1 border-t pt-2 text-xs">
          {refund.history.map((event, i) => (
            <li key={i}>
              <b>{refundLabel(event.status)}</b> · {formatDateTime(event.at)}
              {audit ? <span className="opacity-70"> · {event.by} · {event.note}</span> : null}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
