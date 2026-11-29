import { describe, it, expect } from "vitest";
import { computeQuote, rentalDays, cancellationRefund, fromPence, pence } from "../src/lib/pricing";

/**
 * Critical business-rule tests: pricing is recomputed server-side and the
 * cancellation policy boundaries are contractual (72h / 24h).
 */
describe("rentalDays", () => {
  it("rounds partial days up to a full day", () => {
    const a = new Date("2027-03-10T10:00:00Z");
    const b = new Date("2027-03-11T10:00:01Z"); // 1 second over 24h
    expect(rentalDays(a, b)).toBe(2);
  });

  it("never returns less than one day", () => {
    const a = new Date("2027-03-10T10:00:00Z");
    const b = new Date("2027-03-10T18:00:00Z");
    expect(rentalDays(a, b)).toBe(1);
  });

  it("returns 0 when return precedes pickup", () => {
    const a = new Date("2027-03-12T10:00:00Z");
    const b = new Date("2027-03-10T10:00:00Z");
    expect(rentalDays(a, b)).toBe(0);
  });
});

describe("computeQuote", () => {
  const base = {
    dailyRate: 425,
    pickupAt: new Date("2027-04-01T10:00:00Z"),
    returnAt: new Date("2027-04-04T10:00:00Z"), // exactly 3 days
  };

  it("prices three days correctly and derives VAT as total/6", () => {
    const q = computeQuote(base);
    expect(q.days).toBe(3);
    expect(q.subtotalPence).toBe(425 * 100 * 3);
    expect(q.totalPence).toBe(127_500);
    expect(q.vatPence).toBe(Math.round(127_500 / 6));
  });

  it("applies promo percentage to subtotal + extras combined", () => {
    const q = computeQuote({
      ...base,
      extras: [{ id: "x", name: "Zero-excess", pricePerDay: 35, priceFlat: null }],
      promoPercentOff: 10,
    });
    const expectedGross = 127_500 + 35 * 100 * 3;
    expect(q.extrasTotalPence).toBe(10_500);
    expect(q.discountTotalPence).toBe(Math.round((expectedGross * 10) / 100));
    expect(q.totalPence).toBe(expectedGross - q.discountTotalPence);
  });

  it("prices flat extras once regardless of length", () => {
    const q = computeQuote({
      ...base,
      extras: [{ id: "d", name: "Delivery", pricePerDay: null, priceFlat: 60 }],
    });
    expect(q.extrasTotalPence).toBe(6_000);
  });

  it("never produces a negative total", () => {
    const q = computeQuote({ ...base, promoPercentOff: 200 });
    expect(q.totalPence).toBe(0);
  });
});

describe("cancellationRefund policy", () => {
  const total = 100_000; // £1,000
  const pickup = new Date("2027-06-10T10:00:00Z");

  it("refunds 100% at exactly 72 hours", () => {
    const now = new Date(pickup.getTime() - 72 * 3_600_000);
    expect(cancellationRefund(pickup, total, now)).toEqual({ percent: 100, amountPence: 100_000 });
  });

  it("refunds 50% between 72h and 24h", () => {
    const now = new Date(pickup.getTime() - 48 * 3_600_000);
    expect(cancellationRefund(pickup, total, now)).toEqual({ percent: 50, amountPence: 50_000 });
  });

  it("is non-refundable inside 24 hours", () => {
    const now = new Date(pickup.getTime() - 23 * 3_600_000);
    expect(cancellationRefund(pickup, total, now)).toEqual({ percent: 0, amountPence: 0 });
  });

  it("is non-refundable after pick-up", () => {
    const now = new Date(pickup.getTime() + 2 * 3_600_000);
    expect(cancellationRefund(pickup, total, now).percent).toBe(0);
  });
});

describe("money helpers", () => {
  it("round-trips pence without drift", () => {
    expect(fromPence(pence("1234.56"))).toBe("1234.56");
    expect(pence(0.1 + 0.2)).toBe(30); // guards float noise at the boundary
  });
});
