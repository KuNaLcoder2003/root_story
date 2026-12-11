import { expect, test } from "@playwright/test";

/* Shopper journeys that work without any backend (demo mode). */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("e2e-cleared")) {
      localStorage.clear();
      sessionStorage.setItem("e2e-cleared", "1");
    }
  });
});

test("home page shows the hero and the shop", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Crunch more");
  await expect(page.locator("#shop .rs-card").first()).toBeVisible();
});

test("add to jhola, change quantity, see totals", async ({ page }) => {
  await page.goto("/");
  await page.locator("#shop").scrollIntoViewIfNeeded();
  const card = page.locator("#shop .rs-card", { hasText: "Jowar Puffs" });
  await card.scrollIntoViewIfNeeded();
  await card.getByRole("button", { name: /ADD TO JHOLA/ }).click();
  await expect(page.getByRole("button", { name: "Open your jhola, 1 item" })).toBeVisible();
  // Wait until the jhola is saved before leaving the page
  await expect.poll(() => page.evaluate(() => localStorage.getItem("rs-jhola-v2") ?? "")).toContain("jowar-puffs-desi-poppers");

  await page.goto("/jhola");
  const summary = page.getByRole("complementary", { name: "Order summary" });
  await expect(summary).toContainText("₹49"); // delivery under ₹999
  await expect(summary).toContainText("₹399"); // the smallest option: a pack of 2
  await page.getByRole("button", { name: /^One more/ }).click();
  await expect(summary).toContainText("₹798");
  await expect(page.getByText(/more for free delivery/)).toBeVisible();
});

test("jhola survives a reload", async ({ page }) => {
  await page.goto("/products/edamame-beans-masala");
  await page.locator(".rs-pdp").getByRole("button", { name: /ADD TO JHOLA/ }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Open your jhola, 1 item" })).toBeVisible();
});

test("product page has back of pack, pack sizes and quantity", async ({ page }) => {
  await page.goto("/products/spinach-chips-leaf-on-fire");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Spinach Chips/i);
  await expect(page.getByRole("heading", { name: "Back of the pack" })).toBeVisible();
  const pdp = page.locator(".rs-pdp");
  await page.getByRole("button", { name: "One more" }).click();
  await expect(pdp.getByRole("button", { name: /ADD TO JHOLA · ₹798/ })).toBeVisible();
  await pdp.getByRole("radio", { name: /Pack of 4/ }).click();
  await expect(pdp.getByRole("button", { name: /ADD TO JHOLA · ₹549/ })).toBeVisible();
});

test("build your own box adds the matching combo", async ({ page }) => {
  await page.goto("/#box");
  const box = page.locator("#box");
  await box.scrollIntoViewIfNeeded();
  await expect(box.getByRole("button", { name: /ADD 3 PACKS · ₹500/ })).toBeVisible();
  await box.getByRole("button", { name: "One less Spinach Chips" }).click();
  await box.getByRole("button", { name: /ADD 2 PACKS · ₹420/ }).click();
  await expect(page.getByRole("button", { name: "Open your jhola, 1 item" })).toBeVisible();
});

test("coming soon lists the upcoming range with a waitlist sign-up", async ({ page }) => {
  await page.goto("/#coming-soon");
  const soon = page.locator("#coming-soon");
  await soon.scrollIntoViewIfNeeded();
  await expect(soon.locator(".rs-soon-card")).toHaveCount(5);
  for (const name of ["Cheesy", "Pudina", "Peri Pudina", "Vegetable Chips", "Peanut Butter"]) await expect(soon).toContainText(name);
  await expect(soon.getByRole("button", { name: "NOTIFY ME" })).toHaveCount(5);
});

test("combos tab shows the starter box", async ({ page }) => {
  await page.goto("/");
  await page.locator("#shop").scrollIntoViewIfNeeded();
  await page.getByRole("tab", { name: /Combos/ }).click();
  await expect(page.locator("#shop .rs-card", { hasText: "Try All 3" })).toBeVisible();
});

test("private pages send you to log in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/account/orders");
  await expect(page).toHaveURL(/\/login/);
});

test("unknown products are a 404", async ({ page }) => {
  const res = await page.goto("/products/does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("Not found.")).toBeVisible();
});

test("checkout explains demo mode instead of breaking", async ({ page }) => {
  await page.goto("/checkout");
  await expect(page.getByText(/Checkout switches on once Supabase is connected/)).toBeVisible();
});
