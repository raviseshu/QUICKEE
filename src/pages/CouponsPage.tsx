import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useToast } from "../components/Toast";
import {
  CheckIcon,
  CopyIcon,
  SparkleIcon,
  ChevronDownIcon,
} from "../components/Icons";
import { coupons } from "../data/coupons";
import {
  bestCouponForCart,
  calculateCouponDiscount,
  getCouponIssue,
} from "../lib/pricing";
import { formatDate, formatMoney } from "../lib/format";

interface CouponEntry {
  coupon: (typeof coupons)[number];
  issue: ReturnType<typeof getCouponIssue>;
  discount: number;
}

export function CouponsPage() {
  const { totals, applyCoupon, removeCoupon } = useStore();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const subtotal = totals.subtotal;
  const currentCoupon = totals.couponOffer?.coupon ?? null;
  const best = bestCouponForCart(subtotal);

  const entries: CouponEntry[] = coupons.map((coupon) => {
    const issue = getCouponIssue(coupon, subtotal);
    return {
      coupon,
      issue,
      discount: issue ? 0 : calculateCouponDiscount(coupon, subtotal),
    };
  });

  const available = entries.filter((entry) => !entry.issue);
  const unavailable = entries.filter((entry) => Boolean(entry.issue));

  const copyCode = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCode(value);
      pushToast(`${value} copied to clipboard`, { tone: "success" });
      window.setTimeout(() => {
        setCopiedCode((current) => (current === value ? null : current));
      }, 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        pushToast(`${value} copied to clipboard`, { tone: "success" });
      } catch {
        pushToast("Could not copy automatically. Select the code manually.", {
          tone: "error",
        });
      }
      textarea.remove();
    }
  };

  const applyCouponAndReturn = (coupon: (typeof coupons)[number]) => {
    const result = applyCoupon(coupon.code);
    if (result.ok) {
      pushToast(`${coupon.code} applied — you save ${formatMoney(result.offer.discount)}`, {
        tone: "success",
      });
      navigate("/bag");
    } else {
      setManualError(result.issue.message);
    }
  };

  const handleManualSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = code.trim().toUpperCase();

    if (!trimmed) {
      setManualError("Enter a coupon code.");
      return;
    }

    const result = applyCoupon(trimmed);
    if (result.ok) {
      setManualError(null);
      pushToast(`${trimmed} applied — you save ${formatMoney(result.offer.discount)}`, {
        tone: "success",
      });
      navigate("/bag");
      return;
    }

    setManualError(result.issue.message);
  };

  return (
    <div className="page coupons-page">
      <div className="container">
        <div className="page-head coupons-head">
          <div>
            <p className="eyebrow">Step 3 of 4 · Coupons</p>
            <h1>
              Make it
              <br />
              <em>worth it.</em>
            </h1>
          </div>
          <div className="coupons-aside">
            <div className="cart-pill">
              <span>Bag subtotal</span>
              <strong>{formatMoney(subtotal)}</strong>
            </div>
            <Link to="/bag" className="btn btn-ghost">
              Edit bag
            </Link>
          </div>
        </div>

        {currentCoupon && totals.couponOffer ? (
          <div className="applied-banner">
            <span className="applied-icon">
              <CheckIcon />
            </span>
            <div className="applied-text">
              <span className="eyebrow">Coupon applied</span>
              <strong>
                {currentCoupon.code} · saves {formatMoney(totals.couponOffer.discount)}
              </strong>
            </div>
            <div className="applied-actions">
              <Link to="/bag" className="btn btn-dark btn-small">
                View bag
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => {
                  removeCoupon();
                  pushToast("Coupon removed", { tone: "default" });
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="coupon-summary-card">
            <div>
              <p className="eyebrow">Your bag</p>
              <h2>
                {subtotal > 0
                  ? `${formatMoney(subtotal)} before coupons`
                  : "Your bag is empty"}
              </h2>
            </div>
            <Link to="/bag" className="btn btn-ghost">
              {subtotal > 0 ? "Go to bag" : "Add items"}
            </Link>
          </div>
        )}

        <div className="coupon-layout">
          <section className="coupon-column" aria-labelledby="available-title">
            <div className="column-head">
              <h2 id="available-title">Available</h2>
              <p>
                {available.length} {available.length === 1 ? "offer" : "offers"} you can use
                right now
              </p>
            </div>
            <div className="coupon-list">
              {available.map((entry) => (
                <CouponCard
                  key={entry.coupon.code}
                  entry={entry}
                  applied={
                    currentCoupon?.code.toUpperCase() === entry.coupon.code.toUpperCase()
                  }
                  isBest={best?.coupon.code.toUpperCase() === entry.coupon.code.toUpperCase()}
                  copied={copiedCode === entry.coupon.code}
                  onApply={applyCouponAndReturn}
                  onCopy={copyCode}
                />
              ))}
              {available.length === 0 && (
                <div className="coupon-empty">
                  <h3>No offers available for this bag</h3>
                  <p>Add more items, or try a different coupon code below.</p>
                </div>
              )}
            </div>
          </section>

          <aside
            className="coupon-column coupon-unavailable"
            aria-labelledby="unavailable-title"
          >
            <div className="column-head">
              <h2 id="unavailable-title">Unavailable</h2>
              <p>Why these are locked for this bag</p>
            </div>
            <div className="coupon-list">
              {unavailable.map((entry) => (
                <CouponCard
                  key={entry.coupon.code}
                  entry={entry}
                  applied={false}
                  isBest={false}
                  copied={copiedCode === entry.coupon.code}
                  onApply={applyCouponAndReturn}
                  onCopy={copyCode}
                />
              ))}
              {unavailable.length === 0 && (
                <div className="coupon-empty">
                  <h3>Nothing locked out</h3>
                  <p>Every current offer works with this bag.</p>
                </div>
              )}
            </div>
          </aside>
        </div>

        <section className="manual-coupon" aria-labelledby="manual-title">
          <div>
            <p className="eyebrow">Have a code?</p>
            <h2 id="manual-title">Enter it manually</h2>
            <p>
              Codes are case-insensitive. If the code is valid, you will be taken
              to your bag with the updated totals.
            </p>
          </div>
          <form className="manual-form" onSubmit={handleManualSubmit}>
            <label htmlFor="coupon-code" className="sr-only">
              Coupon code
            </label>
            <input
              id="coupon-code"
              name="coupon-code"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                if (manualError) setManualError(null);
              }}
              placeholder="Enter coupon code"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={manualError ? "true" : "false"}
              aria-describedby={manualError ? "coupon-error" : undefined}
            />
            <button type="submit" className="btn btn-primary">
              Apply code
            </button>
          </form>
          {manualError && (
            <p id="coupon-error" className="field-error" role="alert">
              {manualError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

interface CouponCardProps {
  entry: CouponEntry;
  applied: boolean;
  isBest: boolean;
  copied: boolean;
  onApply: (coupon: (typeof coupons)[number]) => void;
  onCopy: (code: string) => void;
}

function CouponCard({
  entry,
  applied,
  isBest,
  copied,
  onApply,
  onCopy,
}: CouponCardProps) {
  const { coupon, issue, discount } = entry;

  return (
    <article
      className={`coupon-card${applied ? " is-applied" : ""}${
        isBest ? " is-best" : ""
      }${issue ? " is-unavailable" : ""}`}
    >
      <div className="coupon-top">
        <div className="coupon-badges">
          {isBest && !issue && (
            <span className="badge badge-best">
              <SparkleIcon /> Best for your bag
            </span>
          )}
          {applied && <span className="badge badge-applied"><CheckIcon /> Applied</span>}
          {issue ? (
            <span className="badge badge-muted">Unavailable</span>
          ) : (
            <span className="badge badge-type">
              {coupon.type === "flat"
                ? `${formatMoney(coupon.value)} off`
                : `${coupon.value}% off${
                    coupon.maxDiscount != null ? ` up to ${formatMoney(coupon.maxDiscount)}` : ""
                  }`}
            </span>
          )}
        </div>
        <button
          type="button"
          className="icon-btn copy-btn"
          onClick={() => onCopy(coupon.code)}
          aria-label={`Copy coupon code ${coupon.code}`}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </button>
      </div>

      <h3 className="coupon-title">{coupon.title}</h3>
      <p className="coupon-description">{coupon.description}</p>

      <div className="coupon-code-row">
        <code className="coupon-code">{coupon.code}</code>
        <button type="button" className="link-btn" onClick={() => onCopy(coupon.code)}>
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>

      <dl className="coupon-meta">
        <div>
          <dt>Minimum order</dt>
          <dd>{formatMoney(coupon.minSubtotal)}</dd>
        </div>
        <div>
          <dt>Expires</dt>
          <dd>{formatDate(coupon.expiresOn)}</dd>
        </div>
        <div>
          <dt>You'd save</dt>
          <dd>{issue ? "—" : formatMoney(discount)}</dd>
        </div>
      </dl>

      {issue ? (
        <p className="coupon-reason">
          <span className="reason-dot" aria-hidden="true" />
          {issue.message}
        </p>
      ) : (
        <button
          type="button"
          className={`btn btn-block${applied ? " btn-ghost" : " btn-primary"}`}
          onClick={() => onApply(coupon)}
          disabled={applied}
        >
          {applied ? "Applied · view bag" : `Apply ${coupon.code}`}
        </button>
      )}

      <details className="coupon-terms">
        <summary>
          Terms & conditions
          <ChevronDownIcon />
        </summary>
        <ul>
          {coupon.terms.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ul>
      </details>
    </article>
  );
}