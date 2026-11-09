import type { PaymentStatus } from "./payment-status";

export type PaymentIntentRequest = {
  appointmentId: string;
  amountCents: number;
  currency: string;
  idempotencyKey: string;
};

export type PaymentIntent = {
  providerReference: string;
  status: PaymentStatus;
  checkoutUrl: string | null;
};

export type PaymentEvent = {
  providerReference: string;
  status: PaymentStatus;
};

export type PaymentProviderUnavailable = {
  ok: false;
  reason: "provider_not_configured";
};

export type PaymentProviderResult<Value> = { ok: true; value: Value } | PaymentProviderUnavailable;

export interface PaymentProvider {
  readonly id: string;
  readonly isLive: boolean;
  createIntent(request: PaymentIntentRequest): Promise<PaymentProviderResult<PaymentIntent>>;
  verifyEvent(payload: string, signature: string): Promise<PaymentProviderResult<PaymentEvent>>;
}

export const disabledPaymentProvider: PaymentProvider = {
  id: "disabled",
  isLive: false,
  async createIntent() {
    return { ok: false, reason: "provider_not_configured" };
  },
  async verifyEvent() {
    return { ok: false, reason: "provider_not_configured" };
  },
};

export function getPaymentProvider(): PaymentProvider {
  return disabledPaymentProvider;
}
