import { Link, NavLink } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { BagIcon, HeartIcon } from "./Icons";

export function Header() {
  const { totals, wishlist } = useStore();

  return (
    <>
      <div className="announcement">
        Free delivery on orders over ₹999 <span aria-hidden="true">·</span> 30-day easy
        returns
      </div>
      <header className="site-header">
        <div className="header-inner container">
          <Link to="/" className="brand" aria-label="QUICKEE home">
            Quickee<span className="brand-dot">.</span>
          </Link>
          <nav className="header-nav" aria-label="Primary">
            <NavLink to="/" end>
              Shop
            </NavLink>
            <NavLink to="/coupons">Coupons</NavLink>
          </nav>
          <div className="header-actions">
            <Link
              to="/wishlist"
              className="icon-link wishlist-link"
              aria-label={`Wishlist, ${wishlist.length} saved items`}
            >
              <HeartIcon />
              {wishlist.length > 0 && <span className="count-pill">{wishlist.length}</span>}
            </Link>
            <Link
              to="/bag"
              className="icon-link bag-link"
              aria-label={`Bag, ${totals.itemCount} ${
                totals.itemCount === 1 ? "item" : "items"
              }`}
            >
              <BagIcon />
              <span className="bag-text">Bag</span>
              {totals.itemCount > 0 && (
                <span className="bag-count" aria-hidden="true">
                  {totals.itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}