import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useToast } from "../components/Toast";
import { ProductCard } from "../components/ProductCard";
import { ItemOptionsDialog } from "../components/ItemOptionsDialog";
import {
  ArrowRightIcon,
  SearchIcon,
  SparkleIcon,
} from "../components/Icons";
import { categories, products } from "../data/products";
import type { Product } from "../types";
import { discountPercent, formatMoney } from "../lib/format";

type SortOption = "featured" | "price-asc" | "price-desc" | "discount";

const sortLabels: Record<SortOption, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  discount: "Biggest discount",
};

const skeletonCards = Array.from({ length: 8 }, (_, index) => index);

export function ListingPage() {
  const { isWishlisted, toggleWishlist: toggleWishlistItem, addItem } = useStore();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [sort, setSort] = useState<SortOption>("featured");
  const [loading, setLoading] = useState(true);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 650);
    return () => window.clearTimeout(timer);
  }, []);

  const visibleProducts = useMemo(() => {
    const search = query.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesCategory = category === "All" || product.category === category;
      const matchesQuery =
        search.length === 0 ||
        product.name.toLowerCase().includes(search) ||
        product.brand.toLowerCase().includes(search) ||
        product.description.toLowerCase().includes(search);
      return matchesCategory && matchesQuery;
    });

    const sorted = [...filtered];
    if (sort === "price-asc") {
      sorted.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
    } else if (sort === "price-desc") {
      sorted.sort((a, b) => b.price - a.price || a.name.localeCompare(b.name));
    } else if (sort === "discount") {
      sorted.sort(
        (a, b) =>
          discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp) ||
          a.name.localeCompare(b.name)
      );
    }

    return sorted;
  }, [query, category, sort]);

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
    setSort("featured");
  };

  const toggleWishlist = (product: Product) => {
    const added = !isWishlisted(product.id);
    toggleWishlistItem(product.id);
    pushToast(
      added ? `${product.name} saved to wishlist` : `${product.name} removed from wishlist`,
      { tone: added ? "success" : "default" }
    );
  };

  const handleDialogSubmit = (variantId: string, qty: number) => {
    if (!activeProduct) return;
    addItem(activeProduct.id, variantId, qty);
    pushToast(`${activeProduct.name} added to bag`, {
      tone: "success",
      action: { label: "View bag", onClick: () => navigate("/bag") },
    });
    setActiveProduct(null);
  };

  const featured = products[0];
  const featuredDiscount = discountPercent(featured.price, featured.mrp);

  return (
    <div className="listing-page">
      <section className="hero container">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" /> New drop · Everyday edit
          </p>
          <h1>
            Good things
            <br />
            for the
            <br />
            <em>everyday.</em>
          </h1>
          <p className="hero-text">
            Careful objects for getting through the day, with a little more joy
            attached. Free delivery on orders over ₹999.
          </p>
          <div className="hero-actions">
            <a href="#catalog" className="btn btn-primary">
              Shop the edit <ArrowRightIcon />
            </a>
            <Link to="/coupons" className="btn btn-ghost">
              See offers
            </Link>
          </div>
          <dl className="hero-meta">
            <div>
              <dt>Objects</dt>
              <dd>16</dd>
            </div>
            <div>
              <dt>Free delivery</dt>
              <dd>₹999</dd>
            </div>
            <div>
              <dt>Returns</dt>
              <dd>30 days</dd>
            </div>
          </dl>
        </div>

        <div className="hero-visual">
          <div className="hero-image-wrap">
            <img src={featured.image} alt={featured.alt} width="900" height="1125" />
            <span className="badge badge-sale hero-badge">{featuredDiscount}% off</span>
            <span className="hero-sticker">
              <SparkleIcon /> Drop 01
            </span>
          </div>
          <div className="hero-caption">
            <div>
              <p className="eyebrow">
                {featured.brand} · {featured.category}
              </p>
              <h2 className="hero-product-name">{featured.name}</h2>
              <p className="hero-product-price">
                <strong>{formatMoney(featured.price)}</strong>
                <del>{formatMoney(featured.mrp)}</del>
              </p>
            </div>
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => setActiveProduct(featured)}
            >
              Add to bag <ArrowRightIcon />
            </button>
          </div>
          <span className="hero-ring" aria-hidden="true" />
        </div>
      </section>

      <section className="catalog" id="catalog">
        <div className="toolbar container">
          <div className="search-wrap">
            <SearchIcon />
            <label htmlFor="product-search" className="sr-only">
              Search products
            </label>
            <input
              id="product-search"
              type="search"
              placeholder="Search products, brands…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>
          <div className="sort-wrap">
            <label htmlFor="sort-products" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-products"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
            >
              {Object.entries(sortLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="category-strip container">
          <div className="category-chips" role="group" aria-label="Filter by category">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip${category === item ? " is-active" : ""}`}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <p className="result-count" role="status" aria-live="polite">
            {visibleProducts.length} {visibleProducts.length === 1 ? "product" : "products"}
          </p>
        </div>

        {loading ? (
          <>
            <div className="product-grid container" aria-hidden="true">
              {skeletonCards.map((item) => (
                <div className="product-card skeleton-card" key={item}>
                  <div className="skeleton-media" />
                  <div className="skeleton-body">
                    <span className="skeleton-line short" />
                    <span className="skeleton-line" />
                    <span className="skeleton-line short" />
                    <span className="skeleton-line price" />
                  </div>
                </div>
              ))}
            </div>
            <p className="sr-only" role="status">
              Loading products…
            </p>
          </>
        ) : visibleProducts.length === 0 ? (
          <div className="empty-state container">
            <div className="empty-icon">
              <SearchIcon />
            </div>
            <h2>No products found</h2>
            <p>Try a different search or clear the filters to see the whole edit.</p>
            <button type="button" className="btn btn-primary" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="product-grid container">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={isWishlisted(product.id)}
                onAdd={setActiveProduct}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        )}
      </section>

      <ItemOptionsDialog
        product={activeProduct ?? products[0]}
        open={activeProduct !== null}
        mode="add"
        onClose={() => setActiveProduct(null)}
        onSubmit={handleDialogSubmit}
      />
    </div>
  );
}