import type { Order, OrderItem, PaymentMethodId } from "../types";
import type { CartTotals, PriceLine } from "./pricing";

export interface BuildOrderParams {
  lines: PriceLine[];
  totals: CartTotals;
  paymentMethodId: PaymentMethodId;
  paymentLabel: string;
  address: Order["address"];
  deliverySlot: string;
  estimatedDelivery: string;
  now?: Date;
}

export function createOrderId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = new Uint8Array(6);
  crypto.getRandomValues(values);
  const suffix = Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
  return `QK-${suffix}`;
}

export function buildOrder({
  lines,
  totals,
  paymentMethodId,
  paymentLabel,
  address,
  deliverySlot,
  estimatedDelivery,
  now = new Date(),
}: BuildOrderParams): Order {
  const items: OrderItem[] = lines.map((line) => ({
    productId: line.product.id,
    productName: line.product.name,
    brand: line.product.brand,
    variantLabel: line.variant.label,
    image: line.product.image,
    qty: line.qty,
    unitPrice: line.unitPrice,
    lineTotal: line.linePrice,
  }));

  return {
    id: createOrderId(),
    createdAt: now.toISOString(),
    paymentMethodId,
    paymentLabel,
    amount: totals.payable,
    address,
    deliverySlot,
    estimatedDelivery,
    items,
    subtotal: totals.subtotal,
    merchandiseDiscount: totals.merchandiseDiscount,
    couponCode: totals.couponOffer?.coupon.code ?? null,
    couponDiscount: totals.couponOffer?.discount ?? 0,
    deliveryFee: totals.deliveryFee,
    total: totals.payable,
  };
}