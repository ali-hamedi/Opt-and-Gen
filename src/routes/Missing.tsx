import { useEffect } from "react";
import { Link } from "react-router-dom";
import { pageTitle } from "../lib/identity";

export function Missing() {
  useEffect(() => {
    document.title = pageTitle("Page not found");
  }, []);

  return (
    <section className="page-head missing-page">
      <p className="kicker">404</p>
      <h1>Page not found</h1>
      <p className="lede">This address does not match a page or a catalogued paper or concept.</p>
      <div className="source-buttons">
        <Link className="button small" to="/">Return home</Link>
        <Link to="/papers">Browse the papers →</Link>
        <Link to="/graph?mode=concepts">Browse the concepts →</Link>
      </div>
    </section>
  );
}
