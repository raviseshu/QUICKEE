import { describe, expect, it } from "vitest";
import { calculateCart } from "./pricing";
import { buildOrder, createOrderId } from "./order";
import { buildReceiptText } from "./receipt";
import type { Address } from "../types";

const address: Address = {
  id: "address-1",
  name: "Riya Sharma",
  line: "House 12, Sai Nagar",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560034",
};

describe("orders", () => {
  it("creates readable order ids", () => {
    expect(createOrderId()).toMatch(/^QK-[A-Z0-9]{6}$/);
    expect(createOrderId()).not.toBe(createOrderId());
  });

  it("snapshots the cart into an order", () => {
    const totals = calculateCart([{ productId: "field-runner", variantId: "size-8", qty: 1 }], null);
    const order = buildOrder({
      lines: totals.lines,
      totals,
      paymentMethodId: "cod",
      paymentLabel: "Cash on delivery",
      address,
      deliverySlot: "Today · 4:00–6:00 PM",
      estimatedDelivery: "2026-12-18T00:00:00.000Z",
    });

    expect(order.total).toBe(totals.payable);
    expect(order.items).toHaveLength(1);
    expect(order.items[0].productName).toBe("Field Runner");
    expect(order.items[0].variantLabel).toBe("8");
    expect(order.id).toMatch(/^QK-[A-Z0-9]{6}$/);
  });

  it("builds a receipt with the total and demo disclaimer", () => {
    const totals = calculateCart([{ productId: "terra-mug", variantId: "colour-clay", qty: 2 }], "FLAT200");
    const order = buildOrder({
      lines: totals.lines,
      totals,
      paymentMethodId: "card",
      paymentLabel: "Card · Visa •••• 4242",
      address,
      deliverySlot: "Tomorrow · 9:00–11:00 AM",
      estimatedDelivery: "2026-12-19T00:00:00.000Z",
    });

    const receipt = buildReceiptText(order);
    expect(receipt).toContain(order.id);
    expect(receipt).toContain("Amount paid:");
    expect(receipt).toContain("No payment was taken");
    expect(receipt).toContain("Terra Mug");
  });
});