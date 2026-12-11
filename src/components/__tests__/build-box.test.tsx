import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithStore } from "@/test/render";
import { BuildBox } from "@/components/landing/BuildBox";
import { ComingSoon } from "@/components/landing/ComingSoon";
import { JholaPage } from "@/components/checkout/JholaPage";
import { demoCatalog, groupFamilies, isSnack } from "@/lib/products";

const families = groupFamilies(demoCatalog().filter((p) => p.status === "live"));
const snacks = families.filter((f) => isSnack(f.lead.category));
const combos = families.filter((f) => f.lead.category === "box").map((f) => f.lead);

const summary = () => screen.getByText(/Packed as|one more|Tap \+/).textContent;
const click = (name: string, times = 1) => Array.from({ length: times }).reduce<Promise<void>>((p) => p.then(() => userEvent.click(screen.getByRole("button", { name }))), Promise.resolve());

describe("Build your own box", () => {
  it("starts as one of each and charges the Try All 3 price", () => {
    renderWithStore(<BuildBox families={snacks} combos={combos} />);
    expect(summary()).toMatch(/Packed as Try All 3/);
    expect(screen.getByRole("button", { name: /ADD 3 PACKS · ₹500/ })).toBeInTheDocument();
    for (const f of snacks) expect(screen.getByRole("button", { name: `One more ${f.lead.name}` })).toBeEnabled();
  });

  it("takes any number of packs and packs them at the lowest price", async () => {
    renderWithStore(<BuildBox families={snacks} combos={combos} />);
    await click("One more Edamame Beans");
    expect(summary()).toMatch(/Edamame \+ Jowar \+ Edamame \+ Spinach/);
    expect(screen.getByRole("button", { name: /ADD 4 PACKS · ₹840/ })).toBeInTheDocument();

    await click("One less Spinach Chips");
    await click("One less Jowar Puffs");
    await click("One more Edamame Beans", 5);
    expect(summary()).toMatch(/Edamame Beans \(pack of 3\) \+ Edamame Beans \(pack of 4\)/);
    expect(screen.getByRole("button", { name: /ADD 7 PACKS · ₹1,188/ })).toBeInTheDocument();
    expect(screen.getByText("+1 more")).toBeInTheDocument();
  });

  it("says which pack finishes a mix the shop can't pack yet", async () => {
    renderWithStore(<BuildBox families={snacks} combos={combos} />);
    await click("One less Spinach Chips");
    await click("One more Edamame Beans");
    expect(summary()).toMatch(/Add one more Edamame to finish your box/);
    expect(screen.getByRole("button", { name: "Finish your box first" })).toBeInTheDocument();
  });

  it("adds the packs and combos it splits into to the jhola", async () => {
    renderWithStore(
      <>
        <BuildBox families={snacks} combos={combos} />
        <JholaPage />
      </>,
    );
    await click("One less Spinach Chips");
    await click("One more Edamame Beans");
    await click("One more Jowar Puffs");
    await userEvent.click(screen.getByRole("button", { name: /ADD 4 PACKS · ₹840/ }));
    expect(await screen.findByRole("link", { name: "Edamame + Jowar" })).toBeInTheDocument();
    expect(screen.getByText("2 items, ready when you are.")).toBeInTheDocument();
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
