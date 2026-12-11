import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithStore } from "@/test/render";
import { BuildBox } from "@/components/landing/BuildBox";
import { ComingSoon } from "@/components/landing/ComingSoon";
import { JholaPage } from "@/components/checkout/JholaPage";
import { demoCatalog, groupFamilies, isSnack } from "@/lib/products";

const families = groupFamilies(demoCatalog());
const snacks = families.filter((f) => isSnack(f.lead.category));
const combos = families.filter((f) => f.lead.category === "box").map((f) => f.lead);

const box = () => screen.getByText(/Your box:/).textContent;

describe("Build your own box", () => {
  it("starts as one of each and charges the Try All 3 price", () => {
    renderWithStore(<BuildBox families={snacks} combos={combos} />);
    expect(box()).toMatch(/Try All 3/);
    expect(screen.getByRole("button", { name: /ADD 3 PACKS · ₹500/ })).toBeInTheDocument();
    // A fourth pack can't join a mixed box
    for (const f of snacks) expect(screen.getByRole("button", { name: `One more ${f.lead.name}` })).toBeDisabled();
  });

  it("prices every mix as one of the shop's own packs or combos", async () => {
    renderWithStore(<BuildBox families={snacks} combos={combos} />);
    await userEvent.click(screen.getByRole("button", { name: "One less Edamame Beans" }));
    expect(box()).toMatch(/Jowar \+ Spinach/);
    expect(screen.getByRole("button", { name: /ADD 2 PACKS · ₹399/ })).toBeInTheDocument();
    // Two of one flavour plus one of another isn't a box the shop sells
    expect(screen.getByRole("button", { name: "One more Jowar Puffs" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "One less Spinach Chips" }));
    expect(screen.getByText(/the smallest box is two packs/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "One more Jowar Puffs" }));
    await userEvent.click(screen.getByRole("button", { name: "One more Jowar Puffs" }));
    await userEvent.click(screen.getByRole("button", { name: "One more Jowar Puffs" }));
    expect(box()).toMatch(/Jowar Puffs · Pack of 4/);
    expect(screen.getByRole("button", { name: /ADD 4 PACKS · ₹549/ })).toBeInTheDocument();
  });

  it("adds the matching combo to the jhola", async () => {
    renderWithStore(
      <>
        <BuildBox families={snacks} combos={combos} />
        <JholaPage />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "One less Spinach Chips" }));
    await userEvent.click(screen.getByRole("button", { name: /ADD 2 PACKS · ₹420/ }));
    expect(await screen.findByRole("link", { name: "Edamame + Jowar" })).toBeInTheDocument();
  });
});

describe("Coming soon", () => {
  const jowar = demoCatalog().find((p) => p.slug === "jowar-puffs-desi-poppers")!;
  const next = { ...jowar, id: "6f1f5f2e-0000-4000-8000-000000000001", slug: "next-flavour", name: "Next Flavour", status: "waitlist" as const };

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } })),
    );
  });

  it("hides itself when nothing is coming", () => {
    const { container } = renderWithStore(<ComingSoon products={[]} userEmail={null} />);
    expect(container.querySelector("#coming-soon")).toBeNull();
  });

  it("signs people up for a coming-soon product", async () => {
    renderWithStore(<ComingSoon products={[next]} userEmail={null} />);
    expect(screen.getByRole("link", { name: "Next Flavour" })).toHaveAttribute("href", "/products/next-flavour");
    await userEvent.type(screen.getByLabelText(/Email me when Next Flavour lands/), "me@example.com");
    await userEvent.click(screen.getByRole("button", { name: "NOTIFY ME" }));
    expect(await screen.findByText(/You're on the list/)).toBeInTheDocument();
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith("/api/waitlist", expect.objectContaining({ body: JSON.stringify({ productId: next.id, email: "me@example.com" }) })),
    );
  });
});
