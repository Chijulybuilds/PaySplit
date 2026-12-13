import { expect, test } from "@playwright/test";

/**
 * The product in one run, with the mock payment and KYC providers:
 * sign up → wallet → rule → deposit while unverified (it must WAIT) →
 * KYC with a fake camera → the waiting deposit is split → receipt.
 *
 * Needs DATABASE_URL pointing at a throwaway database (a Neon branch is ideal).
 * Chromium is started with a fake camera by playwright.config.ts launch args.
 */
test.skip(Boolean(process.env.E2E_SKIP_DB), "E2E_SKIP_DB is set");
test.use({ permissions: ["camera"] });

test("unverified deposits wait, then split after KYC", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;

  await page.goto("/signup");
  await page.getByLabel("Name").fill("Ada Okafor");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /Good day, Ada/ })).toBeVisible();
  await expect(page.getByText(/verify your identity/i).first()).toBeVisible();

  // wallet
  await page.goto("/wallets");
  await page.getByRole("button", { name: /Create wallet/ }).first().click();
  await page.getByLabel("Wallet name").fill("Rent");
  await page.getByRole("button", { name: "Create wallet" }).last().click();
  await expect(page.getByText("Wallet created.")).toBeVisible();

  // rule: 200,000 fixed into the wallet
  await page.goto("/rules");
  await page.getByRole("button", { name: /Add new rule/ }).click();
  await page.getByLabel("Rule name").fill("Rent savings");
  await page.getByLabel("Wallet").selectOption({ label: "Rent" });
  await page.getByLabel("Amount (₦)").fill("200000");
  await page.getByRole("button", { name: "Activate split rule" }).click();
  await expect(page.getByText("Split rule activated.")).toBeVisible();

  // deposit while unverified: recorded but not split
  await page.goto("/account");
  await page.getByRole("button", { name: "Simulate deposit" }).click();
  await expect(page.getByText(/Verify your identity and it will be split/)).toBeVisible();

  // KYC with the mock provider
  await page.goto("/kyc");
  await page.getByLabel("Phone number").fill("08034567890");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("NIN").fill("70123456789");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Open camera" }).click();
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Take photo" }).click();
  await page.getByRole("button", { name: "Verify my identity" }).click();
  await expect(page.getByRole("heading", { name: "You're verified" })).toBeVisible();

  // the waiting deposit was split into the wallet
  await page.goto("/transactions");
  await expect(page.getByRole("link", { name: /^PS-/ }).first()).toBeVisible();
  await page.getByRole("link", { name: /^PS-/ }).first().click();
  await expect(page.getByRole("heading", { name: "Receipt" })).toBeVisible();
});
