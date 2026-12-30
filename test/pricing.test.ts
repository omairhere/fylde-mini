import { describe, expect, it } from "vitest";
import { db, resetDb } from "../src/db";
import { computeTotals, isPriceLockActive, lastSinglePenDispatch  } from "../src/lib/pricing";
import type { Order } from "../src/types";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2027-01-20T10:00:00Z");

describe("isPriceLockActive", () => {
  it("is off when there was no previous single pen", () => {
    expect(isPriceLockActive(null, now)).toBe(false);
  });
  it("is on 24 days after dispatch", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 24 * DAY), now)).toBe(true);
  });
  it("is off 25 days and 1 hour after dispatch", () => {
    const dispatched = new Date(now.getTime() - 25 * DAY - 60 * 60 * 1000);
    expect(isPriceLockActive(dispatched, now)).toBe(false);
  });
});

describe("computeTotals", () => {
  resetDb();

  it("adds delivery to a zero-VAT order", () => {
    const t = computeTotals(
      [{ productId: 1, quantity: 1, unitPrice: "109.00" }],
      db.products,
      "4.99",
    );
    expect(t).toEqual({
      subtotal: "109.00",
      vat: "0.00",
      delivery: "4.99",
      total: "113.99",
    });
  });

  it("works out the VAT included in a 20% item", () => {
    const t = computeTotals(
      [{ productId: 3, quantity: 1, unitPrice: "12.00" }],
      db.products,
      "4.99",
    );
    expect(t.vat).toBe("2.00");
    expect(t.total).toBe("16.99");
  });
});

describe("computeTotals: total", () => {
  it("adds delivery as a number and keeps 2 decimals", () => {
    resetDb();
    const t = computeTotals(
      [{ productId: 4, quantity: 1, unitPrice: "3.50" }],
      db.products,
      "4.99",
    );
    expect(t.total).toBe("8.49");
  });
});

describe("computeTotals: mixed basket", () => {
  it("takes VAT only from the 20% lines and never adds it to the total", () => {
    resetDb();
    const t = computeTotals(
      [
        { productId: 1, quantity: 1, unitPrice: "149.00" },
        { productId: 3, quantity: 2, unitPrice: "12.00" },
      ],
      db.products,
      "4.99",
    );
    expect(t).toEqual({ subtotal: "173.00", vat: "4.00", delivery: "4.99", total: "177.99" });
  });
});

describe("isPriceLockActive: boundary", () => {
  it("is on 1ms before 25 days", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 25 * DAY + 1), now)).toBe(true);
  });
  it("is off at exactly 25 days", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 25 * DAY), now)).toBe(false);
  });
});

describe("lastSinglePenDispatch", () => {
  const order = (id: number, productId: number, dispatchedAt: string): Order => ({
    id,
    userId: "u_alice",
    status: "dispatched",
    lines: [{ productId, quantity: 1, unitPrice: "149.00" }],
    subtotal: "149.00",
    vat: "0.00",
    delivery: "4.99",
    total: "153.99",
    createdAt: new Date(dispatchedAt),
    dispatchedAt: new Date(dispatchedAt),
    paymentId: `pay_${id}`,
  });

  it("returns the latest single-pen dispatch, ignoring other products", () => {
    resetDb();
    const orders = [
      order(1, 1, "2026-10-01T10:00:00Z"),
      order(2, 2, "2026-12-01T10:00:00Z"),
      order(3, 3, "2026-12-20T10:00:00Z"), // vitamins: must not count
    ];
    expect(lastSinglePenDispatch(orders, db.products)).toEqual(new Date("2026-12-01T10:00:00Z"));
  });
});