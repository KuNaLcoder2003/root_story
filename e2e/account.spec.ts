import { expect, test } from "@playwright/test";

/* Needs a real Supabase project: E2E_USE_ENV=1 E2E_EMAIL=… E2E_PASSWORD=… npm run test:e2e
   Use a test customer account (it creates an address). */

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
test.skip(process.env.E2E_USE_ENV !== "1" || !email || !password, "Set E2E_USE_ENV=1, E2E_EMAIL and E2E_PASSWORD to run");

test("log in, add an address, reach payment", async ({ page }) => {
  await page.goto("/login?next=/account");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "LOG IN" }).click();
  await expect(page).toHaveURL(/\/account/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Namaste");

  await page.goto("/products/sambhar-salted-edamame");
  await page.locator(".rs-pdp").getByRole("button", { name: /ADD TO JHOLA/ }).click();
  await page.goto("/checkout");

  if (await page.getByRole("button", { name: "SAVE AND USE THIS ADDRESS" }).isVisible()) {
    await page.getByLabel("Full name").fill("E2E Tester");
    await page.getByLabel("Mobile number").fill("9876543210");
    await page.getByLabel("House, building and street").fill("1 Test Street");
    await page.getByLabel("Pincode").fill("302001");
    await page.getByLabel("City").fill("Jaipur");
    await page.getByLabel("State").selectOption("Rajasthan");
    await page.getByRole("button", { name: "SAVE AND USE THIS ADDRESS" }).click();
  }
  await expect(page.getByRole("button", { name: /^PAY ₹/ })).toBeEnabled();
});
