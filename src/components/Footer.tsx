import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-top">
        <div className="footer-brand">
          <Link to="/" className="brand brand-light" aria-label="QUICKEE home">
            Quickee<span className="brand-dot">.</span>
          </Link>
          <p>
            Good things for the everyday. A fictional storefront, built as an
            engineering assignment.
          </p>
        </div>
        <nav className="footer-nav" aria-label="Footer">
          <Link to="/">Shop</Link>
          <Link to="/bag">Bag</Link>
          <Link to="/coupons">Coupons</Link>
          <Link to="/wishlist">Wishlist</Link>
        </nav>
        <div className="footer-note">
          <p>Free delivery on orders over ₹999.</p>
          <p>Payments are fully mocked. No card details are stored.</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© 2026 QUICKEE</span>
        <span>Designed and built as a demo.</span>
      </div>
    </footer>
  );
}