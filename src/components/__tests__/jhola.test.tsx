import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithStore } from "@/test/render";
import { JholaPage } from "@/components/checkout/JholaPage";
import { ProductCard } from "@/components/landing/ProductCard";
import { lineFromProduct } from "@/lib/cart";
import { demoCatalog } from "@/lib/products";

const catalog = demoCatalog();
const creamy = catalog.find((p) => p.slug === "classic-creamy")!;
const edamame = catalog.find((p) => p.slug === "jaipuri-masala-edamame")!;
const comingSoon = catalog.find((p) => p.status === "waitlist")!;

function seedJhola(lines: ReturnType<typeof lineFromProduct>[]) {
  window.localStorage.setItem("rs-jhola-v2", JSON.stringify(lines));
}

beforeEach(() => {
  // The store refreshes prices from the server on load: answer with the catalogue
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ products: catalog }), { headers: { "Content-Type": "application/json" } })),
  );
});

describe("Jhola page", () => {
  it("shows an empty state", async () => {
    renderWithStore(<JholaPage />);
    expect(await screen.findByText("Your jhola is empty")).toBeInTheDocument();
  });

  it("totals the saved jhola and charges delivery under ₹399", async () => {
    seedJhola([lineFromProduct(edamame, 2)]);
    renderWithStore(<JholaPage />);
    const summary = await screen.findByRole("complementary", { name: "Order summary" });
    expect(within(summary).getByText("₹98")).toBeInTheDocument();
    expect(within(summary).getByText("₹49")).toBeInTheDocument(); // delivery
    expect(within(summary).getByText("₹147")).toBeInTheDocument();
    expect(screen.getByText(/₹301 more for free delivery/)).toBeInTheDocument();
  });

  it("updates quantities and unlocks free delivery", async () => {
    seedJhola([lineFromProduct(creamy, 1)]);
    renderWithStore(<JholaPage />);
    await userEvent.click(await screen.findByRole("button", { name: `One more ${creamy.name}` }));
    const summary = screen.getByRole("complementary", { name: "Order summary" });
    await waitFor(() => expect(within(summary).getAllByText("₹698")).toHaveLength(2));
    expect(within(summary).getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("Free delivery unlocked")).toBeInTheDocument();
  });

  it("removes a line at zero", async () => {
    seedJhola([lineFromProduct(creamy, 1), lineFromProduct(edamame, 1)]);
    renderWithStore(<JholaPage />);
    await userEvent.click(await screen.findByRole("button", { name: `Remove ${creamy.name}` }));
    await waitFor(() => expect(screen.queryByRole("link", { name: creamy.name })).not.toBeInTheDocument());
    expect(screen.getByRole("link", { name: edamame.name })).toBeInTheDocument();
  });

  it("drops items the server says are no longer on sale", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ products: [{ ...creamy, status: "archived" }, edamame] }))));
    seedJhola([lineFromProduct(creamy, 1), lineFromProduct(edamame, 1)]);
    renderWithStore(<JholaPage />);
    await waitFor(() => expect(screen.queryByRole("link", { name: creamy.name })).not.toBeInTheDocument());
  });
});

describe("Product card", () => {
  it("adds a live product to the jhola", async () => {
    renderWithStore(
      <>
        <ProductCard product={edamame} />
        <JholaPage />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: /ADD TO JHOLA/ }));
    expect(await screen.findByText("1 item, ready when you are.")).toBeInTheDocument();
  });

  it("offers the waitlist instead of a buy button for coming-soon products", () => {
    renderWithStore(<ProductCard product={comingSoon} />);
    expect(screen.queryByRole("button", { name: /ADD TO JHOLA/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /JOIN WAITLIST/ })).toHaveAttribute("href", `/products/${comingSoon.slug}#waitlist`);
  });

  it("shows sold out when stock runs out", () => {
    renderWithStore(<ProductCard product={{ ...creamy, stock: 0 }} />);
    expect(screen.getByText("SOLD OUT")).toBeInTheDocument();
  });

  it("flips to the back of the pack and back", async () => {
    renderWithStore(<ProductCard product={creamy} />);
    const front = `Flip ${creamy.name} to read the back of the pack`;
    await userEvent.click(screen.getByRole("button", { name: front }));
    // Only the face that's showing is reachable by keyboard and screen readers
    const back = screen.getByRole("button", { name: /Flip back/ });
    expect(screen.queryByRole("button", { name: front })).not.toBeInTheDocument();
    expect(screen.getByText(creamy.ingredients)).toBeInTheDocument();
    await userEvent.click(back);
    expect(await screen.findByRole("button", { name: front })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Flip back/ })).not.toBeInTheDocument();
  });
});
