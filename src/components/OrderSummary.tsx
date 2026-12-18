import type { CartTotals } from "../lib/pricing";
import { formatDate, formatMoney } from "../lib/format";
import { getEstimatedDelivery } from "../data/checkout";

interface OrderSummaryProps {
  totals: CartTotals;
  slotId: string;
  paymentLabel?: string;
}

export function OrderSummary({ totals, slotId, paymentLabel }: OrderSummaryProps) {
  return (
    <div className="order-summary">
      <div className="summary-items">
        {totals.lines.map((line) => (
          <div className="summary-item" key={`${line.product.id}::${line.variant.id}`}>
            <img
              src={line.product.image}
              alt=""
              width="64"
              height="80"
              loading="lazy"
            />
            <div className="summary-item-info">
              <p className="summary-item-name">{line.product.name}</p>
              <p className="summary-item-meta">
                {line.product.variantType}: {line.variant.label} × {line.qty}
              </p>
            </div>
            <span className="summary-item-price">{formatMoney(line.linePrice)}</span>
          </div>
        ))}
      </div>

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
        <p className="summary-saving">You're saving {formatMoney(totals.savings)}</p>
      )}

      <div className="payable-row">
        <dt>Amount payable</dt>
        <dd>{formatMoney(totals.payable)}</dd>
      </div>

      <div className="summary-meta">
        <p>
          <span>Estimated delivery</span>
          <span>{formatDate(getEstimatedDelivery(slotId).toISOString())}</span>
        </p>
        {paymentLabel && (
          <p>
            <span>Payment</span>
            <span>{paymentLabel}</span>
          </p>
        )}
      </div>
    </div>
  );
}