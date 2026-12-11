import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithStore } from "@/test/render";
import { JholaPage } from "@/components/checkout/JholaPage";
import { ProductCard } from "@/components/landing/ProductCard";
import { ProductDetail } from "@/components/product/ProductDetail";
import { lineFromProduct } from "@/lib/cart";
import { demoCatalog } from "@/lib/products";

const catalog = demoCatalog();
const edamame = catalog.find((p) => p.slug === "edamame-beans-masala")!; // pack of 2, ₹449
const edamameOptions = catalog.filter((p) => p.category === "edamame"); // packs of 2, 3 and 4
const jowar = catalog.find((p) => p.slug === "jowar-puffs-desi-poppers")!; // pack of 2, ₹399
const comingSoon = { ...jowar, id: "next-flavour", slug: "next-flavour", name: "Next Flavour", status: "waitlist" as const };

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

  it("totals the saved jhola and charges delivery under ₹999", async () => {
    seedJhola([lineFromProduct(jowar, 2)]);
    renderWithStore(<JholaPage />);
    const summary = await screen.findByRole("complementary", { name: "Order summary" });
    expect(within(summary).getByText("₹798")).toBeInTheDocument();
    expect(within(summary).getByText("₹49")).toBeInTheDocument(); // delivery
    expect(within(summary).getByText("₹847")).toBeInTheDocument();
    expect(screen.getByText(/₹201 more for free delivery/)).toBeInTheDocument();
  });

  it("updates quantities and unlocks free delivery", async () => {
    seedJhola([lineFromProduct(edamame, 2)]);
    renderWithStore(<JholaPage />);
    await userEvent.click(await screen.findByRole("button", { name: `One more ${edamame.name}` }));
    const summary = screen.getByRole("complementary", { name: "Order summary" });
    await waitFor(() => expect(within(summary).getAllByText("₹1,347")).toHaveLength(2));
    expect(within(summary).getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("Free delivery unlocked")).toBeInTheDocument();
  });

  it("removes a line at zero", async () => {
    seedJhola([lineFromProduct(edamame, 1), lineFromProduct(jowar, 1)]);
    renderWithStore(<JholaPage />);
    await userEvent.click(await screen.findByRole("button", { name: `Remove ${edamame.name}` }));
    await waitFor(() => expect(screen.queryByRole("link", { name: edamame.name })).not.toBeInTheDocument());
    expect(screen.getByRole("link", { name: jowar.name })).toBeInTheDocument();
  });

  it("drops items the server says are no longer on sale", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ products: [{ ...edamame, status: "archived" }, jowar] }))));
    seedJhola([lineFromProduct(edamame, 1), lineFromProduct(jowar, 1)]);
    renderWithStore(<JholaPage />);
    await waitFor(() => expect(screen.queryByRole("link", { name: edamame.name })).not.toBeInTheDocument());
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

  it("adds the picked pack option at its own price", async () => {
    renderWithStore(
      <>
        <ProductCard product={edamame} options={edamameOptions} />
        <JholaPage />
      </>,
    );
    expect(screen.getByText(/for pack of 2 · ₹225 per pack/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /Pack of 3/ }));
    expect(screen.getByRole("radio", { name: /Pack of 3/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/for pack of 3 · ₹180 per pack/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /ADD TO JHOLA/ }));
    expect(await screen.findByText("1 item, ready when you are.")).toBeInTheDocument();
    expect(screen.getByText(/Pack of 3 · 300g/)).toBeInTheDocument();
  });

  it("shows sold out when stock runs out", () => {
    renderWithStore(<ProductCard product={{ ...edamame, stock: 0 }} />);
    expect(screen.getByText("SOLD OUT")).toBeInTheDocument();
  });

  it("flips to the back of the pack and back", async () => {
    renderWithStore(<ProductCard product={edamame} />);
    const front = `Flip ${edamame.name} to read the back of the pack`;
    await userEvent.click(screen.getByRole("button", { name: front }));
    // Only the face that's showing is reachable by keyboard and screen readers
    const back = screen.getByRole("button", { name: /Flip back/ });
    expect(screen.queryByRole("button", { name: front })).not.toBeInTheDocument();
    expect(screen.getByText(edamame.ingredients)).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Protein" })).toBeInTheDocument();
    await userEvent.click(back);
    expect(await screen.findByRole("button", { name: front })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Flip back/ })).not.toBeInTheDocument();
  });
});

describe("Product page", () => {
  it("sells a live product with the back of the pack", async () => {
    renderWithStore(<ProductDetail product={edamame} userEmail={null} />);
    expect(screen.getByRole("heading", { level: 1, name: edamame.name })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Back of the pack" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "One more" }));
    expect(screen.getByRole("button", { name: /ADD TO JHOLA · ₹898/ })).toBeInTheDocument();
  });

  it("switches between pack options", async () => {
    renderWithStore(<ProductDetail product={edamame} options={edamameOptions} userEmail={null} />);
    await userEvent.click(screen.getByRole("radio", { name: /Pack of 4/ }));
    expect(screen.getByRole("button", { name: /ADD TO JHOLA · ₹649/ })).toBeInTheDocument();
    expect(screen.getByText(/for pack of 4 · ₹162 per pack/)).toBeInTheDocument();
  });

  it("offers the waitlist, not checkout, for coming-soon products", () => {
    renderWithStore(<ProductDetail product={comingSoon} userEmail={null} />);
    expect(screen.getByRole("heading", { name: "Join the waitlist" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ADD TO JHOLA/ })).not.toBeInTheDocument();
  });
});
