import { describe, expect, it } from "vitest";
import { coupons } from "../data/coupons";
import type { Product } from "../types";
import {
  bestCouponForCart,
  calculateCart,
  DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
} from "./pricing";

function product(
  overrides: Partial<Product> & Pick<Product, "id" | "name" | "price" | "mrp">
): Product {
  return {
    brand: "TEST",
    category: "Home",
    image: "/products/test.jpg",
    alt: "Test product",
    variantType: "Size",
    variants: [{ id: "one", label: "One", priceDelta: 0 }],
    description: "Test product",
    ...overrides,
  };
}

const runner = { productId: "field-runner", variantId: "size-8", qty: 1 };

describe("calculateCart", () => {
  it("applies product discounts and waives delivery above ₹999", () => {
    const cart = calculateCart([runner], null);

    expect(cart.totalMrp).toBe(3200);
    expect(cart.merchandiseDiscount).toBe(701);
    expect(cart.subtotal).toBe(2499);
    expect(cart.deliveryFee).toBe(0);
    expect(cart.freeDelivery).toBe(true);
    expect(cart.payable).toBe(2499);
    expect(cart.savings).toBe(701);
  });

  it("charges delivery below the threshold", () => {
    const cart = calculateCart(
      [{ productId: "loop-socks", variantId: "colour-olive", qty: 1 }],
      null
    );

    expect(cart.subtotal).toBe(599);
    expect(cart.deliveryFee).toBe(DELIVERY_FEE);
    expect(cart.remainingForFreeDelivery).toBe(FREE_DELIVERY_THRESHOLD - 599);
    expect(cart.payable).toBe(648);
  });

  it("supports variant price deltas and quantities", () => {
    const cart = calculateCart(
      [{ productId: "monsoon-plant", variantId: "size-large", qty: 2 }],
      null
    );
    const line = cart.lines[0];

    expect(line.unitPrice).toBe(1599);
    expect(line.lineMrp).toBe(3398);
    expect(line.linePrice).toBe(3198);
    expect(line.lineDiscount).toBe(200);
    expect(cart.subtotal).toBe(3198);
    expect(cart.payable).toBe(3198);
  });

  it("uses the free-delivery threshold exactly at ₹999", () => {
    const catalog = [
      product({ id: "below", name: "Below", price: 998, mrp: 998 }),
      product({ id: "exact", name: "Exact", price: 999, mrp: 999 }),
      product({ id: "above", name: "Above", price: 1000, mrp: 1000 }),
    ];

    expect(calculateCart([{ productId: "below", variantId: "one", qty: 1 }], null, catalog).deliveryFee).toBe(DELIVERY_FEE);
    expect(calculateCart([{ productId: "exact", variantId: "one", qty: 1 }], null, catalog).deliveryFee).toBe(0);
    expect(calculateCart([{ productId: "above", variantId: "one", qty: 1 }], null, catalog).deliveryFee).toBe(0);
  });

  it("caps percentage coupons and applies flat coupons", () => {
    const save15 = calculateCart([runner], "SAVE15");
    expect(save15.couponOffer?.coupon.code).toBe("SAVE15");
    expect(save15.couponOffer?.discount).toBe(300);
    expect(save15.payable).toBe(2199);
    expect(save15.savings).toBe(1001);

    const quick10 = calculateCart([runner], "QUICK10");
    expect(quick10.couponOffer?.discount).toBe(200);

    const flat200 = calculateCart([runner], "FLAT200");
    expect(flat200.couponOffer?.discount).toBe(200);
    expect(flat200.payable).toBe(2299);
  });

  it("blocks flat coupons below the minimum with a clear reason", () => {
    const catalog = [product({ id: "small", name: "Small", price: 1199, mrp: 1199 })];
    const cart = calculateCart([{ productId: "small", variantId: "one", qty: 1 }], "FLAT200", catalog);

    expect(cart.couponOffer).toBeNull();
    expect(cart.couponIssue?.code).toBe("FLAT200");
    expect(cart.couponIssue?.message).toContain("Add ₹1 more");
    expect(cart.payable).toBe(1199);
  });

  it("flags expired coupons", () => {
    const cart = calculateCart([runner], "SPRING25");

    expect(cart.couponOffer).toBeNull();
    expect(cart.couponIssue?.message).toContain("expired");
  });

  it("ignores unknown coupon codes", () => {
    const cart = calculateCart([runner], "NOPE");

    expect(cart.couponOffer).toBeNull();
    expect(cart.couponIssue?.code).toBe("NOPE");
    expect(cart.payable).toBe(2499);
  });

  it("does not let a coupon make delivery free", () => {
    const catalog = [product({ id: "ninety", name: "Ninety", price: 900, mrp: 900 })];
    const cart = calculateCart([{ productId: "ninety", variantId: "one", qty: 1 }], "QUICK10", catalog);

    expect(cart.subtotal).toBe(900);
    expect(cart.couponOffer?.discount).toBe(90);
    expect(cart.deliveryFee).toBe(DELIVERY_FEE);
    expect(cart.payable).toBe(859);
  });

  it("picks the best valid coupon", () => {
    const best = bestCouponForCart(2499);

    expect(best?.coupon.code).toBe("SAVE15");
    expect(best?.discount).toBe(300);
  });
});

describe("coupon data", () => {
  it("includes flat and percentage offers with minimums and expiry dates", () => {
    expect(coupons.length).toBeGreaterThanOrEqual(5);
    expect(coupons.some((coupon) => coupon.type === "flat")).toBe(true);
    expect(coupons.some((coupon) => coupon.type === "percentage")).toBe(true);
    expect(coupons.every((coupon) => coupon.minSubtotal > 0)).toBe(true);
    expect(coupons.every((coupon) => coupon.expiresOn.length === 10)).toBe(true);
  });
});