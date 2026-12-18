import type { Product } from "../types";
import { discountPercent, formatMoney } from "../lib/format";
import { HeartIcon, PlusIcon } from "./Icons";

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onAdd: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onAdd,
  onToggleWishlist,
}: ProductCardProps) {
  const discount = discountPercent(product.price, product.mrp);
  const labels = product.variants.map((variant) => variant.label);
  const variantSummary =
    labels.length > 3
      ? `${product.variantType}: ${labels[0]}–${labels[labels.length - 1]}`
      : `${product.variantType}: ${labels.join(", ")}`;

  return (
    <article className="product-card">
      <div className="product-media">
        <img
          src={product.image}
          alt={product.alt}
          loading="lazy"
          width="900"
          height="1125"
        />
        <div className="product-badges">
          {discount > 0 && <span className="badge badge-sale">{discount}% off</span>}
          {product.badge && <span className="badge badge-static">{product.badge}</span>}
        </div>
        <button
          type="button"
          className={`wishlist-btn${isWishlisted ? " is-active" : ""}`}
          onClick={() => onToggleWishlist(product)}
          aria-pressed={isWishlisted}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
        >
          <HeartIcon fill={isWishlisted ? "currentColor" : "none"} />
        </button>
        <button
          type="button"
          className="quick-add"
          onClick={() => onAdd(product)}
          aria-label={`Add ${product.name} to bag`}
        >
          <PlusIcon />
          <span>Add</span>
        </button>
      </div>
      <div className="product-info">
        <p className="product-brand">{product.brand}</p>
        <h3 className="product-name">{product.name}</h3>
        <p className="product-variant">{variantSummary}</p>
        <div className="product-price-row">
          <span className="product-price">{formatMoney(product.price)}</span>
          <del className="product-mrp">{formatMoney(product.mrp)}</del>
        </div>
      </div>
    </article>
  );
}