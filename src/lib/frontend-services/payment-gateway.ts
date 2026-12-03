/**
 * The only place that talks to the payment gateway. This is a SIMULATION: no
 * money moves. A live integration (e.g. Razorpay refunds) must run on a server,
 * which holds the secret key, and replaces `simulatedGateway`.
 */
export interface GatewayRefundRequest {
  transactionId: string;
  amount: number;
  /** Same key on a retry, so a real gateway never refunds twice. */
  idempotencyKey: string;
}

export type GatewayResult =
  | { status: "processing" | "completed"; refundId: string }
  | { status: "failed"; reason: string };

export interface PaymentGateway {
  submitRefund: (request: GatewayRefundRequest) => GatewayResult;
  fetchRefund: (refundId: string) => GatewayResult;
}

export const simulatedGateway: PaymentGateway = {
  submitRefund: ({ transactionId, amount, idempotencyKey }) => {
    if (!transactionId.startsWith("pay_"))
      return { status: "failed", reason: "The gateway has no payment with this transaction reference." };
    if (!(amount > 0)) return { status: "failed", reason: "The refund amount is invalid." };
    return { status: "processing", refundId: `rfnd_SIM_${idempotencyKey}` };
  },
  fetchRefund: (refundId) => ({ status: "completed", refundId }),
};
