import { describe, expect, it } from "vitest";
import type { AddressInput } from "./validate";
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiryInput,
  isDeclinedUpi,
  isValidCardNumber,
  isValidExpiry,
  isValidUpiId,
  luhnCheck,
  validateAddress,
  validateCardDetails,
  validateUpiId,
} from "./validate";

const validAddress: AddressInput = {
  name: "Riya Sharma",
  line: "House 12, Sai Nagar",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560034",
};

describe("card helpers", () => {
  it("groups card numbers in fours", () => {
    expect(formatCardNumber("4111111111111111")).toBe("4111 1111 1111 1111");
    expect(formatCardNumber("4111 1111")).toBe("4111 1111");
  });

  it("detects card brands", () => {
    expect(detectCardBrand("4111111111111111")).toBe("Visa");
    expect(detectCardBrand("5555555555554444")).toBe("Mastercard");
    expect(detectCardBrand("6200000000000005")).toBe("RuPay");
    expect(detectCardBrand("9999999999999995")).toBe("Card");
  });

  it("checks the Luhn algorithm", () => {
    expect(luhnCheck("4111111111111111")).toBe(true);
    expect(luhnCheck("4111111111111112")).toBe(false);
    expect(isValidCardNumber("4111 1111 1111 1111")).toBe(true);
    expect(isValidCardNumber("4111111111111112")).toBe(false);
    expect(isValidCardNumber("1234")).toBe(false);
  });

  it("formats and validates expiry dates", () => {
    expect(formatExpiryInput("1225")).toBe("12/25");
    expect(formatExpiryInput("12")).toBe("12");
    expect(isValidExpiry("12/30")).toBe(true);
    expect(isValidExpiry("12/20")).toBe(false);
    expect(isValidExpiry("13/30")).toBe(false);
    expect(isValidExpiry("00/30")).toBe(false);
    expect(isValidExpiry("1230")).toBe(true);
  });
});

describe("UPI helpers", () => {
  it("validates UPI IDs and knows the simulated failure", () => {
    expect(isValidUpiId("ravi@upi")).toBe(true);
    expect(isValidUpiId("ravi.sharma@oksbi")).toBe(true);
    expect(isValidUpiId("ravi")).toBe(false);
    expect(isValidUpiId("ravi@")).toBe(false);
    expect(isDeclinedUpi("fail@upi")).toBe(true);
    expect(isDeclinedUpi("FAIL@UPI")).toBe(true);
    expect(isDeclinedUpi("ravi@upi")).toBe(false);
    expect(validateUpiId("")).toBe("Enter your UPI ID.");
    expect(validateUpiId("ravi@upi")).toBeNull();
  });
});

describe("address validation", () => {
  it("accepts a complete address", () => {
    expect(validateAddress(validAddress)).toEqual({});
  });

  it("reports every missing or invalid field", () => {
    const errors = validateAddress({
      name: "R",
      line: "12",
      city: "B",
      state: "K",
      pincode: "123",
    });

    expect(errors.name).toBeTruthy();
    expect(errors.line).toBeTruthy();
    expect(errors.city).toBeTruthy();
    expect(errors.state).toBeTruthy();
    expect(errors.pincode).toBeTruthy();
  });
});

describe("card form validation", () => {
  const validCard = {
    number: "4111 1111 1111 1111",
    name: "Riya Sharma",
    expiry: "12/30",
    cvv: "123",
  };

  it("accepts a valid card form", () => {
    expect(validateCardDetails(validCard)).toEqual({});
  });

  it("reports invalid card details", () => {
    const errors = validateCardDetails({ ...validCard, number: "4111 1111 1111 1112", expiry: "01/20", cvv: "12" });

    expect(errors.number).toBeTruthy();
    expect(errors.expiry).toBeTruthy();
    expect(errors.cvv).toBeTruthy();
  });
});