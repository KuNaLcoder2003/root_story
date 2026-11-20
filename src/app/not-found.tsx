import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rs-auth">
      <div className="rs-auth-card" style={{ textAlign: "center" }}>
        <h1 className="rs-h2">
          <span className="rs-h-line">Crumbs.</span>
          <span className="rs-h-line rs-accent">Not found.</span>
        </h1>
        <p className="rs-lead" style={{ margin: "14px auto 24px" }}>
          That page has been eaten, or never existed.
        </p>
        <Link href="/" className="rs-btn">
          BACK TO THE SHOP
        </Link>
      </div>
    </div>
  );
}
