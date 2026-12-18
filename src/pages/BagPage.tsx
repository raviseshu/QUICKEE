import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useToast } from "../components/Toast";
import { ItemOptionsDialog } from "../components/ItemOptionsDialog";
import { QuantityStepper } from "../components/QuantityStepper";
import {
  ArrowRightIcon,
  BagIcon,
  CheckIcon,
  SparkleIcon,
  TrashIcon,
} from "../components/Icons";
import type { Product } from "../types";
import { products } from "../data/products";
import { formatMoney } from "../lib/format";

interface EditItem {
  product: Product;
  variantId: string;
  qty: number;
}

export function BagPage() {
  const {
    totals,
    couponCode,
    notice,
    addItem,
    setQty,
    removeItem,
    updateVariant,
    removeCoupon,
    toggleWishlist,
    dismissNotice,
  } = useStore();
  const { pushToast } = useToast();
  const [editItem, setEditItem] = useState<EditItem | null>(null);

  const progress = Math.min(
    100,
    Math.round((totals.subtotal / 999) * 100)
  );

  const handleRemove = (product: Product, variantId: string, qty: number) => {
    removeItem(product.id, variantId);
    pushToast(`${product.name} removed from bag`, {
      tone: "default",
      action: {
        label: "Undo",
        onClick: () => addItem(product.id, variantId, qty),
      },
    });
  };

  const handleSaveForLater = (product: Product, variantId: string) => {
    toggleWishlist(product.id);
    removeItem(product.id, variantId);
    pushToast(`${product.name} moved to wishlist`, { tone: "success" });
  };

  const handleUpdate = (variantId: string, qty: number) => {
    if (!editItem) return;
    const { product, variantId: oldVariantId } = editItem;

    if (variantId !== oldVariantId) {
      const existing = totals.lines.find(
        (line) =>
          line.product.id === product.id && line.variant.id === variantId
      );
      const mergedQty = (existing ? existing.qty : 0) + qty;
      updateVariant(product.id, oldVariantId, variantId);
      setQty(product.id, variantId, mergedQty);
    } else {
      setQty(product.id, variantId, qty);
    }

    setEditItem(null);
    pushToast("Item updated", { tone: "success" });
  };

  if (totals.lines.length === 0) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state bag-empty">
            <div className="empty-icon">
              <BagIcon />
            </div>
            <p className="eyebrow">Step 2 of 4 · Bag</p>
            <h1>Your bag is empty</h1>
            <p className="empty-text">
              You have not added anything yet. The everyday edit is waiting.
            </p>
            <Link to="/" className="btn btn-primary">
              Start shopping <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page bag-page">
      <div className="container">
        <div className="page-head">
          <p className="eyebrow">Step 2 of 4 · Bag</p>
          <h1>
            Your bag
            <br />
            <em>with intent.</em>
          </h1>
          <p className="page-intro">
            {totals.itemCount} {totals.itemCount === 1 ? "item" : "items"} ·{" "}
            {totals.merchandiseDiscount + (totals.couponOffer?.discount ?? 0)} total savings
          </p>
        </div>

        {notice && (
          <div className="notice notice-warning" role="status">
            <span>{notice.message}</span>
            <button type="button" className="btn btn-ghost btn-small" onClick={dismissNotice}>
              Dismiss
            </button>
          </div>
        )}

        <div className="bag-layout">
          <div className="bag-items">
            {totals.lines.map((line) => (
              <div className="bag-item" key={`${line.product.id}::${line.variant.id}`}>
                <img
                  className="bag-item-image"
                  src={line.product.image}
                  alt=""
                  width="900"
                  height="1125"
                />
                <div className="bag-item-main">
                  <div className="bag-item-top">
                    <div>
                      <p className="bag-item-brand">{line.product.brand}</p>
                      <h2 className="bag-item-name">{line.product.name}</h2>
                      <p className="bag-item-variant">
                        {line.product.variantType}: {line.variant.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="icon-btn bag-item-remove"
                      onClick={() =>
                        handleRemove(line.product, line.variant.id, line.qty)
                      }
                      aria-label={`Remove ${line.product.name} from bag`}
                    >
                      <TrashIcon />
                    </button>
                  </div>

                  <div className="bag-item-bottom">
                    <div className="bag-item-price">
                      <span>{formatMoney(line.unitPrice)} each</span>
                      <strong>{formatMoney(line.linePrice)}</strong>
                    </div>
                    <QuantityStepper
                      value={line.qty}
                      onChange={(qty) =>
                        setQty(line.product.id, line.variant.id, qty)
                      }
                      label={`${line.product.name} quantity`}
                    />
                    <div className="bag-item-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-small"
                        onClick={() =>
                          setEditItem({
                            product: line.product,
                            variantId: line.variant.id,
                            qty: line.qty,
                          })
                        }
                      >
                        Change variant
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-small"
                        onClick={() => handleSaveForLater(line.product, line.variant.id)}
                      >
                        Save for later
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <div className="bag-footer">
              <Link to="/" className="btn btn-ghost">
                Continue shopping
              </Link>
              <p>Prices include applicable taxes. Delivery is calculated at checkout.</p>
            </div>
          </div>

          <aside className="summary-card" aria-labelledby="summary-title">
            <div className="summary-head">
              <h2 id="summary-title">Price summary</h2>
              <span className="summary-pill">Step 2 of 4</span>
            </div>

            {totals.couponOffer ? (
              <div className="coupon-summary">
                <div>
                  <span className="coupon-summary-label">Applied coupon</span>
                  <strong>{totals.couponOffer.coupon.code}</strong>
                </div>
                <span className="coupon-summary-amount">
                  −{formatMoney(totals.couponOffer.discount)}
                </span>
                <button type="button" className="link-btn" onClick={removeCoupon}>
                  Remove
                </button>
              </div>
            ) : (
              <Link to="/coupons" className="coupon-prompt">
                <span>
                  <strong>Have a coupon?</strong>
                  <br />
                  Apply one to save more.
                </span>
                <ArrowRightIcon />
              </Link>
            )}

            {totals.couponIssue && (
              <div className="notice notice-warning notice-compact" role="status">
                <span>{totals.couponIssue.message}</span>
                <button type="button" className="link-btn" onClick={removeCoupon}>
                  Remove
                </button>
              </div>
            )}

            <dl className="price-breakdown">
              <div>
                <dt>MRP</dt>
                <dd>{formatMoney(totals.totalMrp)}</dd>
              </div>
              {totals.merchandiseDiscount > 0 && (
                <div>
                  <dt>Product discount</dt>
                  <dd>−{formatMoney(totals.merchandiseDiscount)}</dd>
                </div>
              )}
              {totals.couponOffer && (
                <div>
                  <dt>Coupon ({totals.couponOffer.coupon.code})</dt>
                  <dd>−{formatMoney(totals.couponOffer.discount)}</dd>
                </div>
              )}
              <div>
                <dt>Delivery</dt>
                <dd>{totals.freeDelivery ? "Free" : formatMoney(totals.deliveryFee)}</dd>
              </div>
            </dl>

            {totals.savings > 0 && (
              <div className="saving-highlight">
                <SparkleIcon />
                <p>
                  <strong>You're saving {formatMoney(totals.savings)}</strong>
                  <span>
                    {totals.merchandiseDiscount > 0 &&
                      `Product savings ${formatMoney(totals.merchandiseDiscount)}`}
                    {totals.merchandiseDiscount > 0 && totals.couponOffer && " · "}
                    {totals.couponOffer &&
                      `Coupon ${formatMoney(totals.couponOffer.discount)}`}
                  </span>
                </p>
              </div>
            )}

            <div className="delivery-progress">
              <div className="delivery-progress-top">
                <span>
                  {totals.freeDelivery ? (
                    <>
                      <CheckIcon /> You've unlocked free delivery
                    </>
                  ) : (
                    <>Add {formatMoney(totals.remainingForFreeDelivery)} more for free delivery</>
                  )}
                </span>
                <span>{progress}%</span>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label="Free delivery progress"
              >
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="payable-row">
              <dt>Amount payable</dt>
              <dd>{formatMoney(totals.payable)}</dd>
            </div>

            <Link to="/checkout" className="btn btn-primary btn-block">
              Continue to checkout <ArrowRightIcon />
            </Link>
            <Link to="/" className="btn btn-ghost btn-block">
              Continue shopping
            </Link>
            <p className="summary-fine">
              {couponCode ? `Coupon ${couponCode} is applied to this bag.` : "Add a coupon to lower the total."}
              {" "}Free delivery on orders over ₹999.
            </p>
          </aside>
        </div>
      </div>

      <ItemOptionsDialog
        product={editItem?.product ?? products[0]}
        open={editItem !== null}
        mode="edit"
        initialVariantId={editItem?.variantId}
        initialQty={editItem?.qty}
        onClose={() => setEditItem(null)}
        onSubmit={handleUpdate}
      />
    </div>
  );
}