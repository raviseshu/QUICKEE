import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useToast } from "../components/Toast";
import {
  ArrowRightIcon,
  CheckIcon,
  DownloadIcon,
  ShareIcon,
} from "../components/Icons";
import { downloadReceipt, shareReceipt } from "../lib/receipt";
import { formatDate, formatDateTime, formatMoney } from "../lib/format";

export function SuccessPage() {
  const { lastOrder, clearCart } = useStore();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  if (!lastOrder) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <h1>No order found</h1>
            <p>This order does not exist on this device, or the bag has been cleared.</p>
            <Link to="/" className="btn btn-primary">
              Continue shopping <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const order = lastOrder;
  const firstName = order.address.name.split(" ")[0];

  const handleDownload = () => {
    downloadReceipt(order);
    pushToast("Receipt downloaded", { tone: "success" });
  };

  const handleShare = async () => {
    const result = await shareReceipt(order);
    if (result === "shared") pushToast("Receipt shared", { tone: "success" });
    else if (result === "copied")
      pushToast("Receipt copied to clipboard", { tone: "success" });
    else pushToast("Sharing is unavailable. Try downloading the receipt.", {
      tone: "error",
    });
  };

  const handleContinue = () => {
    clearCart();
    navigate("/");
  };

  return (
    <div className="success-page">
      <div className="container success-container">
        <div className="success-hero">
          <div className="success-icon" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <circle className="success-circle" cx="50" cy="50" r="44" />
              <path className="success-check" d="M30 52l14 14 28-30" />
            </svg>
          </div>
          <p className="eyebrow">Order confirmed</p>
          <h1>
            Thanks, {firstName}.
            <br />
            <em>Your order is on its way.</em>
          </h1>
          <p className="success-intro">
            This is a demo order, but it feels like one: your payment was simulated,
            and your receipt is ready whenever you need it.
          </p>
        </div>

        <div className="success-card">
          <div className="success-top">
            <div>
              <span>Order ID</span>
              <strong>{order.id}</strong>
            </div>
            <div>
              <span>Date</span>
              <strong>{formatDateTime(order.createdAt)}</strong>
            </div>
            <div>
              <span>Amount paid</span>
              <strong>{formatMoney(order.amount)}</strong>
            </div>
            <div>
              <span>Payment</span>
              <strong>{order.paymentLabel}</strong>
            </div>
            <div>
              <span>Estimated delivery</span>
              <strong>{formatDate(order.estimatedDelivery)}</strong>
            </div>
          </div>

          <div className="success-items">
            <h2>
              Items <span>({order.items.length} lines)</span>
            </h2>
            <ul>
              {order.items.map((item) => (
                <li key={`${item.productId}-${item.variantLabel}-${item.qty}`}>
                  <img src={item.image} alt="" width="64" height="80" loading="lazy" />
                  <div>
                    <p className="success-item-name">
                      {item.productName} <span>· {item.brand}</span>
                    </p>
                    <p className="success-item-meta">
                      {item.variantLabel} × {item.qty}
                    </p>
                  </div>
                  <strong>{formatMoney(item.lineTotal)}</strong>
                </li>
              ))}
            </ul>
          </div>

          <dl className="success-breakdown">
            <div>
              <dt>MRP</dt>
              <dd>{formatMoney(order.subtotal + order.merchandiseDiscount)}</dd>
            </div>
            {order.merchandiseDiscount > 0 && (
              <div>
                <dt>Product savings</dt>
                <dd>−{formatMoney(order.merchandiseDiscount)}</dd>
              </div>
            )}
            {order.couponCode && (
              <div>
                <dt>Coupon ({order.couponCode})</dt>
                <dd>−{formatMoney(order.couponDiscount)}</dd>
              </div>
            )}
            <div>
              <dt>Delivery</dt>
              <dd>{order.deliveryFee === 0 ? "Free" : formatMoney(order.deliveryFee)}</dd>
            </div>
            <div className="success-total">
              <dt>Amount paid</dt>
              <dd>{formatMoney(order.total)}</dd>
            </div>
          </dl>

          <div className="success-delivery">
            <div>
              <span>Delivering to</span>
              <p>
                {order.address.name}, {order.address.line}, {order.address.city},{" "}
                {order.address.state} {order.address.pincode}
              </p>
            </div>
            <div>
              <span>Slot</span>
              <p>
                {order.deliverySlot} · arriving by {formatDate(order.estimatedDelivery)}
              </p>
            </div>
          </div>

          <div className="success-actions">
            <button type="button" className="btn btn-primary" onClick={handleContinue}>
              Continue shopping <ArrowRightIcon />
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleDownload}>
              <DownloadIcon /> Download receipt
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleShare}>
              <ShareIcon /> Share receipt
            </button>
          </div>

          <p className="success-disclaimer">
            <CheckIcon /> This was a mock payment. No money was taken and no card
            details were stored.
          </p>
        </div>
      </div>
    </div>
  );
}