import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { db, resetDb } from "../src/db";

beforeEach(() => resetDb());

const placeOrder = (userId: string, lines: unknown) =>
    app.request("/orders", {
        method: "POST",
        headers: { "content-type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ lines }),
    });

describe("order privacy", () => {
    it("lets the owner read their order but returns 404 to anyone else", async () => {
        await placeOrder("u_alice", [{ productId: 1, quantity: 1 }]);

        const own = await app.request("/orders/1", { headers: { "x-user-id": "u_alice" } });
        const other = await app.request("/orders/1", { headers: { "x-user-id": "u_bob" } });

        expect(own.status).toBe(200);
        expect(other.status).toBe(404);
    });
});

describe("quantity validation", () => {
    it.each([0, -1, 1.5])("rejects quantity %s", async (quantity) => {
        const res = await placeOrder("u_alice", [{ productId: 1, quantity }]);
        expect(res.status).toBe(400);
        expect(db.orders).toHaveLength(0);
    });
});