import type { Order, Refund, RefundStatus } from "@/types/commerce";

import type { ActionResult } from "./actions";
import { inr } from "./calc";
import { COLLECTIONS, nextId, nowIso, readCollection, writeCollection } from "./collections";
import { notifyCustomer } from "./notify";
import { simulatedGateway, type GatewayResult, type PaymentGateway } from "./payment-gateway";

/** Refund lifecycle: Initiated -> Processing -> Completed | Failed (Failed can be retried). */

export const REFUND_STATUSES: readonly RefundStatus[] = ["Initiated", "Processing", "Completed", "Failed"];

export const refundLabel = (status: RefundStatus): string => `Refund ${status}`;

const LEGACY: Record<string, RefundStatus> = {
  Pending: "Initiated",
  Approved: "Initiated",
  Processed: "Completed",
  Rejected: "Failed",
};

/** Records saved before the lifecycle existed carry the old status names. */
export const normalizeRefund = (refund: Refund): Refund => {
  const status = LEGACY[refund.status as string];
  return status ? { ...refund, status } : refund;
};

const fail = (message: string): { ok: false; message: string } => ({ ok: false, message });

const readRefunds = () => readCollection(COLLECTIONS.refunds).map(normalizeRefund);

function find(refundId: string) {
  return readRefunds().find((r) => r.id === refundId);
}

/** Writes a status change with its audit entry and keeps the order's payment status in step. */
function transition(
  refund: Refund,
  status: RefundStatus,
  by: string,
  note: string,
  changes: Partial<Refund> = {},
): Refund {
  const at = nowIso();
  const updated: Refund = {
    ...refund,
    ...changes,
    status,
    note,
    updatedAt: at,
    completedAt: status === "Completed" ? at : refund.completedAt,
    failureReason: status === "Failed" ? note : "",
    history: [...(refund.history ?? []), { status, at, by, note }],
  };
  writeCollection(COLLECTIONS.refunds, readRefunds().map((r) => (r.id === refund.id ? updated : r)));

  const orders = readCollection(COLLECTIONS.orders);
  const order = orders.find((o) => o.id === refund.orderId);
  if (!order) return updated;
  // A part refund on a live order (e.g. goodwill) leaves its payment as it is.
  if (status === "Completed" && order.orderStatus === "Cancelled") {
    writeCollection(
      COLLECTIONS.orders,
      orders.map((o) => (o.id === order.id ? { ...o, paymentStatus: "Refunded" as const } : o)),
    );
  }
  const message: Record<RefundStatus, string> = {
    Initiated: `A refund of ${inr(refund.amount)} has been initiated.`,
    Processing: `Your refund of ${inr(refund.amount)} is being processed.`,
    Completed: `Your refund of ${inr(refund.amount)} is complete. It may take a few working days to reach your account.`,
    Failed: `Your refund of ${inr(refund.amount)} could not be completed yet. Our team will retry it.`,
  };
  notifyCustomer(order.customerEmail, {
    category: "Refund",
    title: `${refundLabel(status)}: order ${order.id}`,
    message: message[status],
    link: `/store/account/orders/${order.id}`,
  });
  return updated;
}

/** Raises the refund for a cancelled, paid order. At most one full refund per order. */
export function initiateRefund(orderId: string, by: string, reason = "Order cancelled"): ActionResult<Refund> {
  const order: Order | undefined = readCollection(COLLECTIONS.orders).find((o) => o.id === orderId);
  if (!order) return fail("Order not found.");
  if (order.orderStatus !== "Cancelled") return fail("Only cancelled orders can be refunded.");
  if (order.paymentStatus !== "Paid") return fail("There is no payment to refund on this order.");
  const refunds = readRefunds();
  if (refunds.some((r) => r.orderId === orderId)) return fail("A refund already exists for this order.");
  const refund: Refund = {
    id: nextId("REF-", refunds),
    orderId,
    customerName: order.customerName,
    amount: order.total,
    reason,
    status: "Initiated",
    requestedAt: nowIso(),
    note: "",
    paymentTransactionId: order.transactionId,
    attempts: 0,
    history: [],
  };
  writeCollection(COLLECTIONS.refunds, [refund, ...refunds]);
  const saved = transition(refund, "Initiated", by, "Refund raised for the cancelled order.");
  return { ok: true, data: saved, message: `Refund ${saved.id} initiated.` };
}

function applyGateway(refund: Refund, result: GatewayResult, by: string): ActionResult<Refund> {
  if (result.status === "failed") {
    const saved = transition(refund, "Failed", by, result.reason);
    return fail(`Refund ${saved.id} failed: ${result.reason}`);
  }
  const status = result.status === "completed" ? "Completed" : "Processing";
  const saved = transition(
    refund,
    status,
    by,
    status === "Completed" ? "Confirmed by the payment gateway." : "Accepted by the payment gateway.",
    { gatewayRefundId: result.refundId },
  );
  return { ok: true, data: saved, message: `${saved.id}: ${refundLabel(status)}.` };
}

/** Sends an Initiated refund to the gateway, or retries a Failed one. */
export function submitRefund(
  refundId: string,
  by: string,
  gateway: PaymentGateway = simulatedGateway,
): ActionResult<Refund> {
  const refund = find(refundId);
  if (!refund) return fail("Refund not found.");
  if (refund.status !== "Initiated" && refund.status !== "Failed")
    return fail(`A refund that is ${refund.status.toLowerCase()} cannot be submitted again.`);
  const order = readCollection(COLLECTIONS.orders).find((o) => o.id === refund.orderId);
  if (!order) return fail("The order for this refund no longer exists.");
  if (order.paymentStatus !== "Paid") return fail("This order has no captured payment to refund.");
  if (!(refund.amount > 0 && refund.amount <= order.total))
    return fail("The refund amount does not match the order payment.");

  const attempted = { ...refund, attempts: (refund.attempts ?? 0) + 1, paymentTransactionId: order.transactionId };
  let result: GatewayResult;
  try {
    result = gateway.submitRefund({
      transactionId: order.transactionId,
      amount: refund.amount,
      idempotencyKey: refund.id,
    });
  } catch {
    result = { status: "failed", reason: "The payment gateway could not be reached." };
  }
  return applyGateway(attempted, result, by);
}

/** Asks the gateway where a Processing refund stands. */
export function checkRefundStatus(
  refundId: string,
  by: string,
  gateway: PaymentGateway = simulatedGateway,
): ActionResult<Refund> {
  const refund = find(refundId);
  if (!refund) return fail("Refund not found.");
  if (refund.status !== "Processing" || !refund.gatewayRefundId)
    return fail("Only a refund being processed can be checked.");
  let result: GatewayResult;
  try {
    result = gateway.fetchRefund(refund.gatewayRefundId);
  } catch {
    // Outcome unknown: leave it Processing so it is not paid twice by a retry.
    return fail("The payment gateway could not be reached. Try again later.");
  }
  if (result.status === "processing")
    return { ok: true, data: refund, message: "The gateway is still processing this refund." };
  return applyGateway(refund, result, by);
}

/**
 * Records an outcome confirmed outside the application (gateway dashboard or
 * bank statement), for refunds that are stuck or were paid manually.
 */
export function reconcileRefund(
  refundId: string,
  outcome: "Completed" | "Failed",
  detail: string,
  by: string,
): ActionResult<Refund> {
  const refund = find(refundId);
  if (!refund) return fail("Refund not found.");
  if (refund.status === "Completed") return fail("This refund is already completed.");
  const text = detail.trim();
  if (!text) return fail(outcome === "Completed" ? "Enter the transaction reference." : "Enter the failure reason.");
  const order = readCollection(COLLECTIONS.orders).find((o) => o.id === refund.orderId);
  if (outcome === "Completed" && order?.paymentStatus !== "Paid")
    return fail("This order has no captured payment to refund.");
  const saved = transition(
    refund,
    outcome,
    by,
    outcome === "Completed" ? `Reconciled manually. Reference: ${text}` : text,
    outcome === "Completed" ? { gatewayRefundId: text } : {},
  );
  return { ok: true, data: saved, message: `${saved.id}: ${refundLabel(outcome)}.` };
}
