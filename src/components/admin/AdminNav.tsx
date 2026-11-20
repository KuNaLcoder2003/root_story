"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/landing/icons";

export function AdminNav({ counts, email }: { counts: { toPack: number; waiting: number; attention: number }; email: string }) {
  const path = usePathname();
  const items = [
    { href: "/admin", label: "Dashboard", exact: true },
    { href: "/admin/orders", label: "Orders", badge: counts.toPack, tone: "warn" },
    { href: "/admin/products", label: "Products" },
    { href: "/admin/waitlist", label: "Waitlist", badge: counts.waiting, tone: "info" },
    { href: "/admin/products/import", label: "Import CSV", exact: true },
  ];
  return (
    <aside className="rs-admin-side">
      <Logo light />
      <nav aria-label="Admin">
        {items.map((i) => {
          const current = i.exact ? path === i.href : path.startsWith(i.href) && !(i.href === "/admin/products" && path === "/admin/products/import");
          return (
            <Link key={i.href} href={i.href} aria-current={current ? "page" : undefined}>
              {i.label}
              {i.badge ? <span className={`rs-badge rs-badge-${i.tone}`}>{i.badge}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="rs-admin-side-foot">
        {counts.attention > 0 && (
          <Link href="/admin/orders?status=attention" style={{ color: "#f4a3bf" }}>
            {counts.attention} need attention
          </Link>
        )}
        <Link href="/">View shop</Link>
        <span>{email}</span>
        <form action="/auth/signout" method="post">
          <button type="submit" className="rs-text-btn" style={{ color: "var(--page)" }}>
            Log out
          </button>
        </form>
      </div>
    </aside>
  );
}
