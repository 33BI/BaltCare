export const paymentStatuses = [
  "requires_payment",
  "processing",
  "paid",
  "failed",
  "cancelled",
  "refunded",
] as const;

export type PaymentStatus = (typeof paymentStatuses)[number];

const transitions: Record<PaymentStatus, readonly PaymentStatus[]> = {
  requires_payment: ["processing", "cancelled"],
  processing: ["paid", "failed", "cancelled"],
  paid: ["refunded"],
  failed: ["processing", "cancelled"],
  cancelled: [],
  refunded: [],
};

export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  return transitions[from].includes(to);
}

export function isTerminalPaymentStatus(status: PaymentStatus): boolean {
  return transitions[status].length === 0;
}

export function isSettledPaymentStatus(status: PaymentStatus): boolean {
  return status === "paid" || status === "refunded";
}
