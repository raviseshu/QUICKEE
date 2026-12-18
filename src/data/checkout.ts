import type { PaymentMethodId } from "../types";

export const upiApps = [
  { id: "gpay", name: "Google Pay", short: "GP" },
  { id: "phonepe", name: "PhonePe", short: "PP" },
  { id: "paytm", name: "Paytm", short: "₹" },
];

export const quickBanks = ["HDFC", "ICICI", "SBI", "Axis"];

export const banks = [
  "HDFC Bank",
  "ICICI Bank",
  "State Bank of India",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "IndusInd Bank",
  "IDFC First Bank",
  "Bank of Baroda",
  "Punjab National Bank",
  "Canara Bank",
];

export interface SavedCard {
  id: string;
  brand: string;
  last4: string;
  expiry: string;
}

export const savedCards: SavedCard[] = [
  { id: "saved-visa", brand: "Visa", last4: "4242", expiry: "08/30" },
  { id: "saved-master", brand: "Mastercard", last4: "5581", expiry: "09/29" },
];

export const deliverySlots = [
  { id: "today", label: "Today · 4:00–6:00 PM", offsetDays: 0 },
  { id: "tomorrow", label: "Tomorrow · 9:00–11:00 AM", offsetDays: 1 },
  { id: "day-after", label: "In 2 days · 2:00–4:00 PM", offsetDays: 2 },
] as const;

export type DeliverySlotId = (typeof deliverySlots)[number]["id"];

export function getDeliverySlot(id: string) {
  return deliverySlots.find((slot) => slot.id === id) ?? deliverySlots[0];
}

export function getEstimatedDelivery(slotId: string, from = new Date()): Date {
  const slot = getDeliverySlot(slotId);
  const date = new Date(from);
  date.setDate(date.getDate() + slot.offsetDays);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function paymentMethodLabel(method: PaymentMethodId, detail?: string): string {
  switch (method) {
    case "upi":
      return detail ? `UPI · ${detail}` : "UPI";
    case "card":
      return detail ? `Card · ${detail}` : "Card";
    case "netbanking":
      return "Net banking";
    case "cod":
      return "Cash on delivery";
  }
}