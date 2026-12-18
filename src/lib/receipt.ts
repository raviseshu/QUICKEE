import type { Order } from "../types";
import { formatDateTime, formatMoney, formatDate } from "./format";

export function buildReceiptText(order: Order): string {
  const lines = [
    "QUICKEE — Order receipt",
    "========================",
    `Order: ${order.id}`,
    `Date: ${formatDateTime(order.createdAt)}`,
    `Amount paid: ${formatMoney(order.total)}`,
    `Payment: ${order.paymentLabel}`,
    `Delivery slot: ${order.deliverySlot}`,
    `Estimated delivery: ${formatDate(order.estimatedDelivery)}`,
    "",
    "Items",
    "-----",
    ...order.items.map(
      (item) =>
        `${item.qty} × ${item.productName} (${item.brand}, ${item.variantLabel}) — ${formatMoney(item.lineTotal)}`
    ),
    "",
    `Merchandise MRP: ${formatMoney(order.subtotal + order.merchandiseDiscount)}`,
    `Product savings: ${formatMoney(order.merchandiseDiscount)}`,
    order.couponCode ? `Coupon (${order.couponCode}): −${formatMoney(order.couponDiscount)}` : null,
    `Delivery: ${order.deliveryFee === 0 ? "Free" : formatMoney(order.deliveryFee)}`,
    `Amount payable: ${formatMoney(order.total)}`,
    "",
    `Ship to: ${order.address.name}, ${order.address.line}, ${order.address.city}, ${order.address.state} ${order.address.pincode}`,
    "",
    "This is a demo order. No payment was taken and no card details are stored.",
  ].filter((line): line is string => line !== null);

  return lines.join("\n");
}

export function downloadReceipt(order: Order): void {
  const blob = new Blob([buildReceiptText(order)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${order.id}-receipt.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function shareReceipt(order: Order): Promise<"shared" | "copied" | "failed"> {
  const text = buildReceiptText(order);

  if (navigator.share) {
    try {
      await navigator.share({
        title: `QUICKEE receipt ${order.id}`,
        text,
      });
      return "shared";
    } catch (error) {
      if ((error as DOMException)?.name === "AbortError") return "failed";
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}