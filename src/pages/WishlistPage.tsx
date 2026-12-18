import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useToast } from "../components/Toast";
import { ProductCard } from "../components/ProductCard";
import { ItemOptionsDialog } from "../components/ItemOptionsDialog";
import { ArrowRightIcon, HeartIcon } from "../components/Icons";
import { products } from "../data/products";
import type { Product } from "../types";
import { useState } from "react";

export function WishlistPage() {
  const { wishlist, isWishlisted, toggleWishlist: toggleWishlistItem, addItem } = useStore();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  const wishlistProducts = products.filter((product) => wishlist.includes(product.id));

  const toggleWishlist = (product: Product) => {
    const removed = isWishlisted(product.id);
    toggleWishlistItem(product.id);
    pushToast(
      removed ? `${product.name} removed from wishlist` : `${product.name} saved to wishlist`,
      { tone: removed ? "default" : "success" }
    );
  };

  const handleSubmit = (variantId: string, qty: number) => {
    if (!activeProduct) return;
    addItem(activeProduct.id, variantId, qty);
    pushToast(`${activeProduct.name} added to bag`, {
      tone: "success",
      action: { label: "View bag", onClick: () => navigate("/bag") },
    });
    setActiveProduct(null);
  };

  return (
    <div className="page page-small">
      <div className="container">
        <div className="page-head">
          <p className="eyebrow">Your saved items</p>
          <h1>
            Wishlist
            <br />
            <em>for later.</em>
          </h1>
          <p className="page-intro">
            A little shortlist of things worth coming back to. Nothing is in
            your bag yet.
          </p>
        </div>

        {wishlistProducts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <HeartIcon />
            </div>
            <h2>Your wishlist is empty</h2>
            <p>Save a few things you love and they will wait here.</p>
            <Link to="/" className="btn btn-primary">
              Start shopping <ArrowRightIcon />
            </Link>
          </div>
        ) : (
          <>
            <div className="wishlist-toolbar">
              <p>
                {wishlistProducts.length} {wishlistProducts.length === 1 ? "item" : "items"}{" "}
                saved
              </p>
              <Link to="/" className="btn btn-ghost">
                Continue shopping
              </Link>
            </div>
            <div className="product-grid">
              {wishlistProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={isWishlisted(product.id)}
                  onAdd={setActiveProduct}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          </>
        )}

        <ItemOptionsDialog
          product={activeProduct ?? products[0]}
          open={activeProduct !== null}
          mode="add"
          onClose={() => setActiveProduct(null)}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}