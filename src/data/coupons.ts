export type CouponType = "flat" | "percentage";

export interface Coupon {
  code: string;
  title: string;
  description: string;
  type: CouponType;
  value: number;
  maxDiscount?: number;
  minSubtotal: number;
  expiresOn: string;
  terms: string[];
}

export const coupons: Coupon[] = [
  {
    code: "QUICK10",
    title: "10% off, up to ₹200",
    description: "A gentle discount on anything in the bag.",
    type: "percentage",
    value: 10,
    maxDiscount: 200,
    minSubtotal: 500,
    expiresOn: "2027-03-31",
    terms: [
      "Applies to the post-product-discount subtotal.",
      "Maximum saving is ₹200.",
      "Cannot be combined with other coupons.",
    ],
  },
  {
    code: "FLAT200",
    title: "₹200 off your order",
    description: "A flat rupee break when the bag is fuller.",
    type: "flat",
    value: 200,
    minSubtotal: 1200,
    expiresOn: "2027-06-30",
    terms: [
      "Minimum merchandise subtotal of ₹1,200 after product discounts.",
      "Flat ₹200 off, even if the calculated percentage would be higher.",
      "Cannot be combined with other coupons.",
    ],
  },
  {
    code: "SAVE15",
    title: "15% off, up to ₹300",
    description: "The bigger-bag offer, with a sensible cap.",
    type: "percentage",
    value: 15,
    maxDiscount: 300,
    minSubtotal: 999,
    expiresOn: "2027-12-31",
    terms: [
      "Applies to the post-product-discount subtotal.",
      "Maximum saving is ₹300.",
      "Free delivery still kicks in at ₹999.",
    ],
  },
  {
    code: "WELCOME150",
    title: "₹150 off your first order",
    description: "A welcome gift for a fresh start.",
    type: "flat",
    value: 150,
    minSubtotal: 750,
    expiresOn: "2027-01-31",
    terms: [
      "Minimum merchandise subtotal of ₹750 after product discounts.",
      "Flat ₹150 off.",
      "One use per customer. Our demo stores the coupon on this device.",
    ],
  },
  {
    code: "SPRING25",
    title: "25% off, up to ₹400",
    description: "A spring offer that has already run its course.",
    type: "percentage",
    value: 25,
    maxDiscount: 400,
    minSubtotal: 1500,
    expiresOn: "2026-11-30",
    terms: [
      "This offer expired on 30 November 2026.",
      "Shown for completeness and cannot be applied.",
    ],
  },
  {
    code: "PREMIUM250",
    title: "₹250 off on orders over ₹2,500",
    description: "For the full edit, with a deeper flat discount.",
    type: "flat",
    value: 250,
    minSubtotal: 2500,
    expiresOn: "2027-02-28",
    terms: [
      "Minimum merchandise subtotal of ₹2,500 after product discounts.",
      "Flat ₹250 off.",
      "Cannot be combined with other coupons.",
    ],
  },
  {
    code: "MINIS5",
    title: "5% off, up to ₹100",
    description: "A small nudge for a quick basket.",
    type: "percentage",
    value: 5,
    maxDiscount: 100,
    minSubtotal: 400,
    expiresOn: "2027-05-31",
    terms: [
      "Applies to the post-product-discount subtotal.",
      "Maximum saving is ₹100.",
      "Cannot be combined with other coupons.",
    ],
  },
];

export function getCoupon(code: string): Coupon | undefined {
  return coupons.find((coupon) => coupon.code.toUpperCase() === code.toUpperCase());
}