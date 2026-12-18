import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useToast } from "../components/Toast";
import { AddressDialog } from "../components/AddressDialog";
import { Dialog } from "../components/Dialog";
import { OrderSummary } from "../components/OrderSummary";
import {
  BankIcon,
  CardIcon,
  CashIcon,
  CheckIcon,
  LockIcon,
  UpiIcon,
} from "../components/Icons";
import {
  banks,
  deliverySlots,
  getDeliverySlot,
  getEstimatedDelivery,
  quickBanks,
  savedCards,
  upiApps,
} from "../data/checkout";
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiryInput,
  isDeclinedUpi,
  validateCardDetails,
  validateUpiId,
  type CardDetails,
  type CardErrors,
} from "../lib/validate";
import { buildOrder } from "../lib/order";
import { formatDate, formatMoney } from "../lib/format";
import type { Address, PaymentMethodId } from "../types";

const methodOptions: Array<{
  id: PaymentMethodId;
  title: string;
  description: string;
  icon: typeof UpiIcon;
}> = [
  { id: "upi", title: "UPI", description: "Apps, or your own UPI ID", icon: UpiIcon },
  { id: "card", title: "Card", description: "Visa, Mastercard, RuPay or saved cards", icon: CardIcon },
  { id: "netbanking", title: "Net banking", description: "Quick picks or all banks", icon: BankIcon },
  { id: "cod", title: "Cash on delivery", description: "Pay when the order arrives", icon: CashIcon },
];

function maskUpi(value: string): string {
  const [local, domain] = value.trim().split("@");
  if (!domain) return "•••";
  return `${local.slice(0, 1)}•••@${domain}`;
}

export function CheckoutPage() {
  const {
    totals,
    selectedAddress,
    paymentPreference,
    saveAddress,
    setPaymentPreference,
    completeOrder,
  } = useStore();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [addressDialog, setAddressDialog] = useState<{
    open: boolean;
    mode: "edit" | "new";
    address?: Address;
  }>({ open: false, mode: "edit", address: selectedAddress });
  const [slotId, setSlotId] = useState<string>(deliverySlots[0].id);
  const [method, setMethod] = useState<PaymentMethodId>(paymentPreference);
  const [upiMode, setUpiMode] = useState<"app" | "id">("app");
  const [upiApp, setUpiApp] = useState("gpay");
  const [upiId, setUpiId] = useState("");
  const [cardMode, setCardMode] = useState<"saved" | "manual">("saved");
  const [savedCardId, setSavedCardId] = useState<string | null>(savedCards[0]?.id ?? null);
  const [card, setCard] = useState<CardDetails>({
    number: "",
    name: "",
    expiry: "",
    cvv: "",
  });
  const [showCardErrors, setShowCardErrors] = useState(false);
  const [showUpiError, setShowUpiError] = useState(false);
  const [showBankError, setShowBankError] = useState(false);
  const [bank, setBank] = useState("");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const submittingRef = useRef(false);
  const payTimer = useRef<number | null>(null);

  const codAllowed = totals.payable < 5000;
  const savedCard = savedCards.find((item) => item.id === savedCardId) ?? null;
  const cardErrors = validateCardDetails(card);
  const cardDigits = card.number.replace(/\D/g, "");
  const cardBrand = detectCardBrand(cardDigits);

  const upiError = upiMode === "id" ? validateUpiId(upiId) : null;
  const upiValid = upiMode === "app" || (upiId.trim().length > 0 && upiError === null);
  const bankValid = bank.length > 0;
  const codValid = codAllowed;

  const paymentValid =
    method === "upi"
      ? upiValid
      : method === "card"
        ? cardMode === "saved"
          ? Boolean(savedCard)
          : Object.keys(cardErrors).length === 0
        : method === "netbanking"
          ? bankValid
          : codValid;

  useEffect(() => {
    if (method === "cod" && !codAllowed) setMethod("upi");
  }, [method, codAllowed]);

  useEffect(() => {
    return () => {
      if (payTimer.current !== null) window.clearTimeout(payTimer.current);
    };
  }, []);

  const updateCard = (field: keyof CardDetails, value: string) => {
    setCard((current) => ({ ...current, [field]: value }));
  };

  const handleCardChange = (field: keyof CardDetails, value: string) => {
    if (field === "number") updateCard("number", formatCardNumber(value));
    else if (field === "expiry") updateCard("expiry", formatExpiryInput(value));
    else if (field === "cvv") updateCard("cvv", value.replace(/\D/g, "").slice(0, 4));
    else updateCard("name", value);
  };

  const handleMethodChange = (next: PaymentMethodId) => {
    setMethod(next);
    setPaymentPreference(next);
    setPaymentError(null);
    if (next === "upi" && upiMode === "id" && !upiId.trim()) setUpiMode("app");
  };

  const handleSaveAddress = (input: Omit<Address, "id">) => {
    if (addressDialog.address && addressDialog.mode === "edit") {
      saveAddress(input, addressDialog.address.id);
    } else {
      saveAddress(input);
    }
    setAddressDialog((current) => ({ ...current, open: false }));
    pushToast("Address saved", { tone: "success" });
  };

  const getPaymentLabel = () => {
    if (method === "upi") {
      return upiMode === "id"
        ? `UPI · ${maskUpi(upiId)}`
        : `UPI · ${upiApps.find((app) => app.id === upiApp)?.name ?? "UPI"}`;
    }
    if (method === "card") {
      if (cardMode === "saved" && savedCard) {
        return `Card · ${savedCard.brand} •••• ${savedCard.last4}`;
      }
      const last4 = cardDigits.slice(-4);
      return `Card · ${cardBrand}${last4.length === 4 ? ` •••• ${last4}` : ""}`;
    }
    if (method === "netbanking") return `Net banking · ${bank}`;
    return "Cash on delivery";
  };

  const handlePay = () => {
    if (processing || submittingRef.current) return;

    if (!paymentValid) {
      submittingRef.current = false;
      if (method === "card" && cardMode === "manual") setShowCardErrors(true);
      if (method === "upi" && upiMode === "id") setShowUpiError(true);
      if (method === "netbanking") setShowBankError(true);
      pushToast("Choose a valid payment method to continue.", { tone: "error" });
      return;
    }

    submittingRef.current = true;
    setPaymentError(null);
    setProcessing(true);
    setPaymentPreference(method);

    const declined = method === "upi" && upiMode === "id" && isDeclinedUpi(upiId);

    payTimer.current = window.setTimeout(() => {
      submittingRef.current = false;

      if (declined) {
        setProcessing(false);
        setPaymentError(
          `Payment failed for ${upiId.trim()}. This is a simulated decline — try another UPI ID or payment method.`
        );
        return;
      }

      const slot = getDeliverySlot(slotId);
      const order = buildOrder({
        lines: totals.lines,
        totals,
        paymentMethodId: method,
        paymentLabel: getPaymentLabel(),
        address: selectedAddress,
        deliverySlot: slot.label,
        estimatedDelivery: getEstimatedDelivery(slotId).toISOString(),
      });

      completeOrder(order);
      navigate("/success");
    }, 1700);
  };

  if (totals.lines.length === 0) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div className="empty-icon">
              <CashIcon />
            </div>
            <h1>Nothing to check out</h1>
            <p>Your bag is empty. Add a few things before heading to checkout.</p>
            <Link to="/bag" className="btn btn-primary">
              Go to your bag
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const paymentLabel = getPaymentLabel();
  const slot = getDeliverySlot(slotId);

  return (
    <div className="page checkout-page">
      <div className="container">
        <div className="page-head checkout-head">
          <div>
            <p className="eyebrow">Step 4 of 4 · Checkout</p>
            <h1>
              Almost
              <br />
              <em>there.</em>
            </h1>
          </div>
          <Link to="/bag" className="btn btn-ghost">
            ← Back to bag
          </Link>
        </div>

        <div className="checkout-layout">
          <div className="checkout-main">
            <section className="checkout-section" aria-labelledby="address-heading">
              <div className="section-head">
                <div>
                  <span className="section-num">01</span>
                  <h2 id="address-heading">Delivery address</h2>
                </div>
                <div className="section-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() =>
                      setAddressDialog({
                        open: true,
                        mode: "edit",
                        address: selectedAddress,
                      })
                    }
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => setAddressDialog({ open: true, mode: "new" })}
                  >
                    Add new
                  </button>
                </div>
              </div>

              <div className="address-card">
                <div className="address-main">
                  <span className="address-tag">
                    {selectedAddress.id === "address-saved"
                      ? "Saved address"
                      : "Selected address"}
                  </span>
                  <strong>{selectedAddress.name}</strong>
                  <p>{selectedAddress.line}</p>
                  <p>
                    {selectedAddress.city}, {selectedAddress.state} {selectedAddress.pincode}
                  </p>
                  {selectedAddress.landmark && (
                    <p className="address-landmark">Landmark: {selectedAddress.landmark}</p>
                  )}
                </div>
                <span className="address-ready">
                  <CheckIcon /> Ready to deliver
                </span>
              </div>
            </section>

            <section className="checkout-section" aria-labelledby="slot-heading">
              <div className="section-head">
                <div>
                  <span className="section-num">02</span>
                  <h2 id="slot-heading">Delivery slot</h2>
                </div>
              </div>
              <div className="slot-grid" role="radiogroup" aria-label="Delivery slot">
                {deliverySlots.map((option) => {
                  const date = getEstimatedDelivery(option.id);
                  return (
                    <label
                      key={option.id}
                      className={`slot-option${slotId === option.id ? " is-selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="delivery-slot"
                        checked={slotId === option.id}
                        onChange={() => setSlotId(option.id)}
                      />
                      <span className="slot-date">
                        {option.id === "today"
                          ? "Today"
                          : option.id === "tomorrow"
                            ? "Tomorrow"
                            : "In 2 days"}
                      </span>
                      <span className="slot-time">
                        {option.label.split("·")[1]?.trim() ?? option.label}
                      </span>
                      <span className="slot-full-date">{formatDate(date.toISOString())}</span>
                    </label>
                  );
                })}
              </div>
              <p className="section-hint">
                You can change this until the order is dispatched. Current selection:{" "}
                {slot.label}.
              </p>
            </section>

            <section className="checkout-section" aria-labelledby="payment-heading">
              <div className="section-head">
                <div>
                  <span className="section-num">03</span>
                  <h2 id="payment-heading">Payment</h2>
                </div>
                <span className="secure-note">
                  <LockIcon /> Mocked & secure
                </span>
              </div>

              <div className="method-grid" role="radiogroup" aria-label="Payment method">
                {methodOptions.map((option) => {
                  const Icon = option.icon;
                  const disabled = option.id === "cod" && !codAllowed;
                  return (
                    <label
                      key={option.id}
                      className={`method-option${method === option.id ? " is-selected" : ""}${
                        disabled ? " is-disabled" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment-method"
                        checked={method === option.id}
                        disabled={disabled}
                        onChange={() => handleMethodChange(option.id)}
                      />
                      <span className="method-icon">
                        <Icon />
                      </span>
                      <span className="method-text">
                        <strong>{option.title}</strong>
                        <small>
                          {option.id === "cod" && !codAllowed
                            ? "Only for orders under ₹5,000"
                            : option.description}
                        </small>
                      </span>
                      {option.id === "cod" && !codAllowed && (
                        <span className="method-note">Under ₹5,000</span>
                      )}
                      {method === option.id && (
                        <span className="method-check">
                          <CheckIcon />
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              {method === "upi" && (
                <UpiPanel
                  mode={upiMode}
                  onModeChange={(next) => {
                    setUpiMode(next);
                    setShowUpiError(false);
                  }}
                  app={upiApp}
                  onAppChange={setUpiApp}
                  id={upiId}
                  onIdChange={(value) => {
                    setUpiId(value);
                    setShowUpiError(false);
                  }}
                  error={upiError}
                  showError={showUpiError || (upiMode === "id" && Boolean(upiError) && upiId.trim().length > 0)}
                />
              )}

              {method === "card" && (
                <CardPanel
                  mode={cardMode}
                  onModeChange={(next) => {
                    setCardMode(next);
                    setShowCardErrors(false);
                  }}
                  savedCardId={savedCardId}
                  onSavedCardChange={setSavedCardId}
                  card={card}
                  onCardChange={handleCardChange}
                  errors={cardErrors}
                  showErrors={showCardErrors}
                  onShowErrors={() => setShowCardErrors(true)}
                  brand={cardBrand}
                />
              )}

              {method === "netbanking" && (
                <NetBankingPanel
                  bank={bank}
                  onBankChange={(value) => {
                    setBank(value);
                    setShowBankError(false);
                  }}
                  showError={showBankError}
                />
              )}

              {method === "cod" && (
                <div className="payment-panel cod-panel">
                  <p>
                    <CashIcon /> Pay cash when your order arrives. No prepayment is taken.
                  </p>
                  <p className="field-hint">
                    Available because this order is under ₹5,000.
                  </p>
                </div>
              )}

              <div className="pay-area">
                {processing && (
                  <div className="processing-banner" role="status">
                    <span className="spinner" aria-hidden="true" />
                    Contacting {paymentLabel}… please wait.
                  </div>
                )}
                {paymentError && (
                  <div className="notice notice-error" role="alert">
                    <span>{paymentError}</span>
                    <button type="button" className="btn btn-ghost btn-small" onClick={handlePay}>
                      Try again
                    </button>
                  </div>
                )}
                {!paymentValid && !processing && (
                  <p className="pay-hint">Choose a valid payment method to continue.</p>
                )}
                <button
                  id="pay-button"
                  type="button"
                  className="btn btn-primary btn-block pay-btn"
                  onClick={handlePay}
                  disabled={processing || !paymentValid}
                  aria-busy={processing}
                >
                  {processing ? (
                    <>
                      <span className="spinner" aria-hidden="true" /> Processing payment…
                    </>
                  ) : (
                    <>Pay {formatMoney(totals.payable)}</>
                  )}
                </button>
                <p className="pay-fine">
                  This is a mock checkout. No payment will be taken and no card details
                  are stored.
                </p>
              </div>
            </section>
          </div>

          <aside className="checkout-summary-desktop" aria-labelledby="checkout-summary-title">
            <div className="summary-head">
              <h2 id="checkout-summary-title">Order summary</h2>
              <span>
                {totals.itemCount} {totals.itemCount === 1 ? "item" : "items"}
              </span>
            </div>
            <OrderSummary
              totals={totals}
              slotId={slotId}
              paymentLabel={paymentLabel}
            />
            {totals.couponOffer && (
              <Link to="/coupons" className="link-btn summary-coupon-link">
                Change coupon
              </Link>
            )}
          </aside>
        </div>

        <div className="mobile-summary-bar">
          <div>
            <span>Total</span>
            <strong>{formatMoney(totals.payable)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-small"
            onClick={() => setSummaryOpen(true)}
          >
            View summary
          </button>
        </div>

        <Dialog
          open={summaryOpen}
          onClose={() => setSummaryOpen(false)}
          title="Order summary"
          description="A final look at your bag and totals."
          footer={
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => setSummaryOpen(false)}
            >
              Done
            </button>
          }
        >
          <OrderSummary totals={totals} slotId={slotId} paymentLabel={paymentLabel} />
        </Dialog>

        <AddressDialog
          key={`${addressDialog.mode}-${addressDialog.address?.id ?? "new"}`}
          open={addressDialog.open}
          mode={addressDialog.mode}
          initialAddress={addressDialog.address}
          onClose={() => setAddressDialog((current) => ({ ...current, open: false }))}
          onSave={handleSaveAddress}
        />
      </div>
    </div>
  );
}

interface UpiPanelProps {
  mode: "app" | "id";
  onModeChange: (mode: "app" | "id") => void;
  app: string;
  onAppChange: (app: string) => void;
  id: string;
  onIdChange: (value: string) => void;
  error: string | null;
  showError: boolean;
}

function UpiPanel({
  mode,
  onModeChange,
  app,
  onAppChange,
  id,
  onIdChange,
  error,
  showError,
}: UpiPanelProps) {
  return (
    <div className="payment-panel">
      <div className="upi-app-grid" role="group" aria-label="Choose a UPI app">
        {upiApps.map((option) => (
          <label
            key={option.id}
            className={`upi-app${mode === "app" && app === option.id ? " is-selected" : ""}`}
          >
            <input
              type="radio"
              name="upi-app"
              checked={mode === "app" && app === option.id}
              onChange={() => {
                onModeChange("app");
                onAppChange(option.id);
              }}
            />
            <span className="upi-app-icon">{option.short}</span>
            <span className="upi-app-name">{option.name}</span>
          </label>
        ))}
      </div>

      <label className={`upi-id-choice${mode === "id" ? " is-selected" : ""}`}>
        <input
          type="radio"
          name="upi-mode"
          checked={mode === "id"}
          onChange={() => onModeChange("id")}
        />
        <span>Use my UPI ID</span>
      </label>

      {mode === "id" && (
        <div className="field upi-id-field">
          <label htmlFor="upi-id">UPI ID</label>
          <input
            id="upi-id"
            value={id}
            onChange={(event) => onIdChange(event.target.value)}
            placeholder="yourname@upi"
            autoComplete="off"
            inputMode="email"
            aria-invalid={showError && Boolean(error)}
            aria-describedby={showError && error ? "upi-id-error" : undefined}
          />
          {showError && error && (
            <p id="upi-id-error" className="field-error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}

      <p className="payment-note">
        <LockIcon /> No real payment is made and your UPI ID is not stored.
      </p>
      <p className="demo-hint">
        Demo: enter <code>fail@upi</code> to see a declined payment.
      </p>
    </div>
  );
}

interface CardPanelProps {
  mode: "saved" | "manual";
  onModeChange: (mode: "saved" | "manual") => void;
  savedCardId: string | null;
  onSavedCardChange: (id: string) => void;
  card: CardDetails;
  onCardChange: (field: keyof CardDetails, value: string) => void;
  errors: CardErrors;
  showErrors: boolean;
  onShowErrors: () => void;
  brand: string;
}

function CardPanel({
  mode,
  onModeChange,
  savedCardId,
  onSavedCardChange,
  card,
  onCardChange,
  errors,
  showErrors,
  onShowErrors,
  brand,
}: CardPanelProps) {
  return (
    <div className="payment-panel">
      <div className="saved-cards" role="group" aria-label="Saved cards">
        {savedCards.map((saved) => (
          <label
            key={saved.id}
            className={`saved-card${mode === "saved" && savedCardId === saved.id ? " is-selected" : ""}`}
          >
            <input
              type="radio"
              name="saved-card"
              checked={mode === "saved" && savedCardId === saved.id}
              onChange={() => {
                onModeChange("saved");
                onSavedCardChange(saved.id);
              }}
            />
            <span className="saved-card-brand">
              <CardIcon />
            </span>
            <span className="saved-card-text">
              <strong>
                {saved.brand} •••• {saved.last4}
              </strong>
              <small>Expires {saved.expiry}</small>
            </span>
            <CheckIcon />
          </label>
        ))}
        <button
          type="button"
          className={`btn btn-ghost btn-small manual-card-btn${mode === "manual" ? " is-active" : ""}`}
          onClick={() => onModeChange("manual")}
        >
          Use a different card
        </button>
      </div>

      {mode === "manual" && (
        <div className="card-form">
          <div className="field">
            <label htmlFor="card-number">Card number</label>
            <div className="input-row">
              <input
                id="card-number"
                value={card.number}
                onChange={(event) => onCardChange("number", event.target.value)}
                onBlur={onShowErrors}
                placeholder="1234 5678 9012 3456"
                inputMode="numeric"
                autoComplete="cc-number"
                aria-invalid={showErrors && Boolean(errors.number)}
                aria-describedby={showErrors && errors.number ? "card-number-error" : undefined}
              />
              <span className="card-brand-chip">{brand}</span>
            </div>
            {showErrors && errors.number && (
              <p id="card-number-error" className="field-error" role="alert">
                {errors.number}
              </p>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="card-name">Name on card</label>
              <input
                id="card-name"
                value={card.name}
                onChange={(event) => onCardChange("name", event.target.value)}
                onBlur={onShowErrors}
                placeholder="Riya Sharma"
                autoComplete="cc-name"
                aria-invalid={showErrors && Boolean(errors.name)}
                aria-describedby={showErrors && errors.name ? "card-name-error" : undefined}
              />
              {showErrors && errors.name && (
                <p id="card-name-error" className="field-error" role="alert">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="card-expiry">Expiry (MM/YY)</label>
              <input
                id="card-expiry"
                value={card.expiry}
                onChange={(event) => onCardChange("expiry", event.target.value)}
                onBlur={onShowErrors}
                placeholder="MM/YY"
                inputMode="numeric"
                autoComplete="cc-exp"
                aria-invalid={showErrors && Boolean(errors.expiry)}
                aria-describedby={showErrors && errors.expiry ? "card-expiry-error" : undefined}
              />
              {showErrors && errors.expiry && (
                <p id="card-expiry-error" className="field-error" role="alert">
                  {errors.expiry}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="card-cvv">CVV</label>
              <input
                id="card-cvv"
                value={card.cvv}
                onChange={(event) => onCardChange("cvv", event.target.value)}
                onBlur={onShowErrors}
                placeholder="123"
                inputMode="numeric"
                autoComplete="cc-csc"
                aria-invalid={showErrors && Boolean(errors.cvv)}
                aria-describedby={showErrors && errors.cvv ? "card-cvv-error" : undefined}
              />
              {showErrors && errors.cvv && (
                <p id="card-cvv-error" className="field-error" role="alert">
                  {errors.cvv}
                </p>
              )}
            </div>
          </div>

          <p className="demo-hint">
            Demo card: <code>4111 1111 1111 1111</code>, any future expiry, any
            3-digit CVV.
          </p>
        </div>
      )}
    </div>
  );
}

interface NetBankingPanelProps {
  bank: string;
  onBankChange: (value: string) => void;
  showError: boolean;
}

function NetBankingPanel({ bank, onBankChange, showError }: NetBankingPanelProps) {
  return (
    <div className="payment-panel">
      <p className="panel-label">Quick picks</p>
      <div className="bank-picks" role="group" aria-label="Quick bank picks">
        {quickBanks.map((option) => (
          <button
            key={option}
            type="button"
            className={`bank-pick${bank === option ? " is-selected" : ""}`}
            onClick={() => onBankChange(option)}
            aria-pressed={bank === option}
          >
            {option}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor="bank-select">All banks</label>
        <select
          id="bank-select"
          value={bank}
          onChange={(event) => onBankChange(event.target.value)}
        >
          <option value="">Choose a bank</option>
          {banks.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      {showError && !bank && (
        <p className="field-error" role="alert">
          Choose a bank to continue.
        </p>
      )}

      <p className="payment-note">
        <LockIcon /> Mocked. No bank credentials are collected.
      </p>
    </div>
  );
}