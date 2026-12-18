import { coupons, type Coupon } from "../data/coupons";
import { products } from "../data/products";
import type { CartItem, Product, Variant } from "../types";
import { formatMoney, formatDate } from "./format";

export const FREE_DELIVERY_THRESHOLD = 999;
export const DELIVERY_FEE = 49;

export interface PriceLine {
  product: Product;
  variant: Variant;
  qty: number;
  unitPrice: number;
  unitMrp: number;
  lineMrp: number;
  linePrice: number;
  lineDiscount: number;
}

export interface CouponOffer {
  coupon: Coupon;
  discount: number;
}

export interface CouponIssue {
  code: string;
  message: string;
}

export interface CartTotals {
  lines: PriceLine[];
  itemCount: number;
  totalMrp: number;
  merchandiseDiscount: number;
  subtotal: number;
  couponOffer: CouponOffer | null;
  couponIssue: CouponIssue | null;
  deliveryFee: number;
  freeDelivery: boolean;
  remainingForFreeDelivery: number;
  savings: number;
  payable: number;
}

export function getVariant(product: Product, variantId: string): Variant | undefined {
  return product.variants.find((variant) => variant.id === variantId);
}

export function isCouponExpired(expiresOn: string, now: Date = new Date()): boolean {
  const expiryEnd = new Date(`${expiresOn}T23:59:59.999`);
  return now.getTime() > expiryEnd.getTime();
}

export function getCouponIssue(
  coupon: Coupon,
  subtotal: number,
  now: Date = new Date()
): CouponIssue | null {
  if (isCouponExpired(coupon.expiresOn, now)) {
    return {
      code: coupon.code,
      message: `This coupon expired on ${formatDate(coupon.expiresOn)}.`,
    };
  }
  if (subtotal < coupon.minSubtotal) {
    return {
      code: coupon.code,
      message: `Add ${formatMoney(coupon.minSubtotal - subtotal)} more to unlock this coupon.`,
    };
  }
  return null;
}

export function calculateCouponDiscount(coupon: Coupon, subtotal: number): number {
  if (subtotal < coupon.minSubtotal) return 0;
  const raw = coupon.type === "flat" ? coupon.value : (subtotal * coupon.value) / 100;
  const capped = coupon.maxDiscount == null ? raw : Math.min(raw, coupon.maxDiscount);
  return Math.min(subtotal, Math.max(0, Math.round(capped)));
}

export function resolveCoupon(
  code: string | null,
  subtotal: number,
  now: Date = new Date()
): { offer: CouponOffer | null; issue: CouponIssue | null } {
  if (!code) return { offer: null, issue: null };
  const coupon = coupons.find((item) => item.code.toUpperCase() === code.toUpperCase());
  if (!coupon) {
    return {
      offer: null,
      issue: { code: code.toUpperCase(), message: "That coupon code is not part of our current offers." },
    };
  }
  const issue = getCouponIssue(coupon, subtotal, now);
  if (issue) return { offer: null, issue };
  return { offer: { coupon, discount: calculateCouponDiscount(coupon, subtotal) }, issue: null };
}

export function calculateCart(
  items: CartItem[],
  couponCode: string | null,
  catalog: Product[] = products,
  now: Date = new Date()
): CartTotals {
  const lines: PriceLine[] = [];

  for (const item of items) {
    if (item.qty <= 0) continue;
    const product = catalog.find((entry) => entry.id === item.productId);
    if (!product) continue;
    const variant = getVariant(product, item.variantId);
    if (!variant) continue;
    const unitPrice = product.price + variant.priceDelta;
    lines.push({
      product,
      variant,
      qty: item.qty,
      unitPrice,
      unitMrp: product.mrp,
      lineMrp: product.mrp * item.qty,
      linePrice: unitPrice * item.qty,
      lineDiscount: (product.mrp - unitPrice) * item.qty,
    });
  }

  const totalMrp = lines.reduce((sum, line) => sum + line.lineMrp, 0);
  const merchandiseDiscount = lines.reduce((sum, line) => sum + line.lineDiscount, 0);
  const subtotal = totalMrp - merchandiseDiscount;
  const { offer, issue } = resolveCoupon(couponCode, subtotal, now);
  const couponDiscount = offer?.discount ?? 0;
  const freeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
  const deliveryFee = lines.length === 0 || freeDelivery ? 0 : DELIVERY_FEE;
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  return {
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.qty, 0),
    totalMrp,
    merchandiseDiscount,
    subtotal,
    couponOffer: offer,
    couponIssue: issue,
    deliveryFee,
    freeDelivery,
    remainingForFreeDelivery,
    savings: merchandiseDiscount + couponDiscount,
    payable: subtotal - couponDiscount + deliveryFee,
  };
}

export function bestCouponForCart(
  subtotal: number,
  now: Date = new Date()
): CouponOffer | null {
  const valid = coupons
    .map((coupon) => ({ coupon, discount: calculateCouponDiscount(coupon, subtotal) }))
    .filter((entry) => entry.discount > 0 && !getCouponIssue(entry.coupon, subtotal, now))
    .sort((a, b) => b.discount - a.discount || a.coupon.code.localeCompare(b.coupon.code));

  return valid[0] ?? null;
}