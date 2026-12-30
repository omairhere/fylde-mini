import { beforeEach, describe, expect, it } from "vitest";
import { app, WEBHOOK_SECRET } from "../src/app";
import { db, resetDb } from "../src/db";

beforeEach(() => resetDb());

const placeOrder = (userId: string) =>
    app.request("/orders", {
        method: "POST",
        headers: { "content-type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ lines: [{ productId: 1, quantity: 1 }] }),
    });

const pay = (orderId: number) =>
    app.request("/webhooks/payment", {
        method: "POST",
        headers: { "content-type": "application/json", "x-webhook-secret": WEBHOOK_SECRET },
        body: JSON.stringify({ orderId, paymentId: `pay_${orderId}`, status: "paid" }),
    });

const aliceCredit = () => db.users.find((u) => u.id === "u_alice")?.credit;

describe("repeated payment webhooks", () => {
    it("rewards the referrer once when the same webhook arrives twice", async () => {
        await placeOrder("u_bob");
        await pay(1);
        const retry = await pay(1);

        expect(retry.status).toBe(200);
        expect(aliceCredit()).toBe("5.00");
    });

    it("does not move a dispatched order back to paid", async () => {
        await placeOrder("u_bob");
        await pay(1);
        db.orders[0]!.status = "dispatched";
        await pay(1);

        expect(db.orders[0]!.status).toBe("dispatched");
    });
});

describe("referral reward", () => {
    it("is not paid again for the friend's second order", async () => {
        await placeOrder("u_bob");
        await pay(1);
        await placeOrder("u_bob");
        await pay(2);

        expect(aliceCredit()).toBe("5.00");
    });
});