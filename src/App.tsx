import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { ToastProvider } from "./components/Toast";
import { StoreProvider } from "./context/StoreContext";
import { BagPage } from "./pages/BagPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { CouponsPage } from "./pages/CouponsPage";
import { ListingPage } from "./pages/ListingPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { SuccessPage } from "./pages/SuccessPage";
import { WishlistPage } from "./pages/WishlistPage";

const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <StoreProvider>
        <BrowserRouter basename={basename}>
          <ScrollToTop />
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <Header />
          <main id="main-content">
            <Routes>
              <Route path="/" element={<ListingPage />} />
              <Route path="/bag" element={<BagPage />} />
              <Route path="/coupons" element={<CouponsPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/success" element={<SuccessPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
        </BrowserRouter>
      </StoreProvider>
    </ToastProvider>
  );
}