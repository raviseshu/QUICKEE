import { Link } from "react-router-dom";
import { ArrowRightIcon } from "../components/Icons";

export function NotFoundPage() {
  return (
    <div className="page">
      <div className="container">
        <div className="empty-state">
          <p className="eyebrow">404</p>
          <h1>This page wandered off.</h1>
          <p>The link may be old or the page may not exist.</p>
          <Link to="/" className="btn btn-primary">
            Back to shopping <ArrowRightIcon />
          </Link>
        </div>
      </div>
    </div>
  );
}