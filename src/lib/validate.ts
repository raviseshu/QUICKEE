import type { Address } from "../types";

export type AddressInput = Omit<Address, "id">;

export function validateAddress(
  input: AddressInput
): Partial<Record<keyof AddressInput, string>> {
  const errors: Partial<Record<keyof AddressInput, string>> = {};

  if (input.name.trim().length < 2) {
    errors.name = "Enter the recipient's name.";
  }
  if (input.line.trim().length < 6) {
    errors.line = "Enter a street address (at least 6 characters).";
  }
  if (input.city.trim().length < 2) {
    errors.city = "Enter a city.";
  }
  if (input.state.trim().length < 2) {
    errors.state = "Enter a state.";
  }
  if (!/^\d{6}$/.test(input.pincode.trim())) {
    errors.pincode = "Enter a 6-digit pincode.";
  }
  if (input.landmark !== undefined && input.landmark.trim().length > 60) {
    errors.landmark = "Keep the landmark under 60 characters.";
  }

  return errors;
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatCardNumber(value: string): string {
  const digits = digitsOnly(value).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function detectCardBrand(digits: string): "Visa" | "Mastercard" | "RuPay" | "Card" {
  if (/^4/.test(digits)) return "Visa";
  if (/^5[1-5]/.test(digits) || /^2(2[2-9]|[3-6]\d|7[0-2])/.test(digits)) return "Mastercard";
  if (/^6[2-7]/.test(digits)) return "RuPay";
  return "Card";
}

export function luhnCheck(value: string): boolean {
  if (!/^\d+$/.test(value) || value.length < 12) return false;

  let sum = 0;
  let double = false;

  for (let index = value.length - 1; index >= 0; index -= 1) {
    let digit = Number(value[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }

  return sum % 10 === 0;
}

export function isValidCardNumber(value: string): boolean {
  const digits = digitsOnly(value);
  return /^\d{15,16}$/.test(digits) && luhnCheck(digits);
}

export function formatExpiryInput(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function normalizeExpiry(value: string): string {
  const digits = digitsOnly(value);
  return digits.length === 4 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function isValidExpiry(value: string, now: Date = new Date()): boolean {
  const normalized = normalizeExpiry(value);
  if (!/^\d{2}\/\d{2}$/.test(normalized)) return false;

  const digits = normalized.replace(/\D/g, "");
  const month = Number(digits.slice(0, 2));
  const year = 2000 + Number(digits.slice(2, 4));
  if (month < 1 || month > 12) return false;

  const expiryEnd = new Date(year, month, 0, 23, 59, 59);
  return expiryEnd.getTime() > now.getTime();
}

export function isValidCvv(value: string): boolean {
  return /^\d{3,4}$/.test(value);
}

export function isValidUpiId(value: string): boolean {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,15}$/.test(value.trim());
}

export function isDeclinedUpi(value: string): boolean {
  return value.trim().toLowerCase() === "fail@upi";
}

export function isValidPincode(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}

export interface CardDetails {
  number: string;
  name: string;
  expiry: string;
  cvv: string;
}

export type CardErrors = Partial<Record<keyof CardDetails, string>>;

export function validateCardDetails(details: CardDetails, now: Date = new Date()): CardErrors {
  const errors: CardErrors = {};

  if (!digitsOnly(details.number)) {
    errors.number = "Enter the card number.";
  } else if (!/^\d{15,16}$/.test(digitsOnly(details.number))) {
    errors.number = "Enter a 15 or 16 digit card number.";
  } else if (!luhnCheck(digitsOnly(details.number))) {
    errors.number = "That card number doesn't look right.";
  }

  if (details.name.trim().length < 2) {
    errors.name = "Enter the name on the card.";
  }

  if (!normalizeExpiry(details.expiry)) {
    errors.expiry = "Enter the expiry date.";
  } else if (!isValidExpiry(details.expiry, now)) {
    errors.expiry = "Enter a future expiry in MM/YY.";
  }

  if (!details.cvv.trim()) {
    errors.cvv = "Enter the CVV.";
  } else if (!isValidCvv(details.cvv)) {
    errors.cvv = "CVV must be 3 or 4 digits.";
  }

  return errors;
}

export function validateUpiId(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your UPI ID.";
  if (!isValidUpiId(trimmed)) return "Enter a valid UPI ID, like yourname@upi.";
  return null;
}