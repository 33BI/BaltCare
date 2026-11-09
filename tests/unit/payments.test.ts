import { describe, expect, it } from "vitest";
import { disabledPaymentProvider, getPaymentProvider } from "@/features/payments/payment-provider";
import {
  canTransitionPayment,
  isSettledPaymentStatus,
  isTerminalPaymentStatus,
  paymentStatuses,
} from "@/features/payments/payment-status";

describe("payment status machine", () => {
  it("allows the happy path", () => {
    expect(canTransitionPayment("requires_payment", "processing")).toBe(true);
    expect(canTransitionPayment("processing", "paid")).toBe(true);
    expect(canTransitionPayment("paid", "refunded")).toBe(true);
  });

  it("allows retrying a failed payment", () => {
    expect(canTransitionPayment("failed", "processing")).toBe(true);
  });

  it("rejects skipping steps and leaving terminal states", () => {
    expect(canTransitionPayment("requires_payment", "paid")).toBe(false);
    expect(canTransitionPayment("paid", "processing")).toBe(false);
    expect(canTransitionPayment("refunded", "paid")).toBe(false);
    expect(canTransitionPayment("cancelled", "processing")).toBe(false);
  });

  it("never allows a transition to the same state", () => {
    for (const status of paymentStatuses) {
      expect(canTransitionPayment(status, status)).toBe(false);
    }
  });

  it("classifies terminal and settled statuses", () => {
    expect(isTerminalPaymentStatus("cancelled")).toBe(true);
    expect(isTerminalPaymentStatus("refunded")).toBe(true);
    expect(isTerminalPaymentStatus("paid")).toBe(false);
    expect(isSettledPaymentStatus("paid")).toBe(true);
    expect(isSettledPaymentStatus("failed")).toBe(false);
  });
});

describe("payment provider", () => {
  it("is disabled by default and refuses to create intents", async () => {
    const provider = getPaymentProvider();
    expect(provider).toBe(disabledPaymentProvider);
    expect(provider.isLive).toBe(false);
    await expect(
      provider.createIntent({
        appointmentId: "a",
        amountCents: 100,
        currency: "EUR",
        idempotencyKey: "k",
      }),
    ).resolves.toEqual({ ok: false, reason: "provider_not_configured" });
    await expect(provider.verifyEvent("{}", "sig")).resolves.toEqual({
      ok: false,
      reason: "provider_not_configured",
    });
  });
});
