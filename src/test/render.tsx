import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { vi } from "vitest";
import { StoreProvider } from "@/components/store";

/* Renders client components inside the jhola store, with Next's router stubbed. */

export const routerMock = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() };

vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

export const RULES = { freeDeliveryFromPaise: 39900, shippingFeePaise: 4900 };

export function renderWithStore(ui: ReactNode) {
  return render(<StoreProvider shippingRules={RULES}>{ui}</StoreProvider>);
}
