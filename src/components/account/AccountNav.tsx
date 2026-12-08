"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const ITEMS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/invoices", label: "Invoices" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/account/settings", label: "Settings" },
];

export function AccountNav() {
  const path = usePathname();
  return (
    <nav aria-label="Account">
      <ul className="rs-subnav">
        {ITEMS.map((i) => {
          const current = i.href === "/account" ? path === "/account" : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={current ? "page" : undefined}>
                {current && <motion.span layoutId="rs-subnav-pill" className="rs-subnav-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                <span>{i.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
