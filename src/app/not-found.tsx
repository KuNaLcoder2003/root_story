import Link from "next/link";
import { Logo } from "@/components/landing/icons";

export default function NotFound() {
  return (
    <div className="rs-auth rs-lost">
      <Logo />
      <div className="rs-auth-card rs-ticket" style={{ textAlign: "center" }}>
        <div className="rs-card-stripes" aria-hidden="true" />
        <img className="rs-lost-art" src="/images/mascots/edamame.webp" alt="The edamame mascot asking: hey, where have you bean?" />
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
