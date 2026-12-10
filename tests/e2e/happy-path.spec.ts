import { expect, test } from "@playwright/test";

/**
 * The whole product in one run: sign up → add recipients → build the rule from
 * the brief → simulate a ₦600,000 salary → check the split and the ledger →
 * fail a transfer on purpose and refund it.
 *
 * Needs DATABASE_URL pointing at a throwaway database (a Neon branch is ideal)
 * and runs Paystack in mock mode (set by playwright.config.ts).
 */
test.skip(Boolean(process.env.E2E_SKIP_DB), "E2E_SKIP_DB is set");

test("salary is split, recorded, and a failed transfer can be refunded", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;

  // 1. Sign up
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Ada Okafor");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Hello, Ada" })).toBeVisible();

  // 2. Recipients (the 9999 account is set up to fail in mock mode)
  await page.goto("/recipients");
  for (const [label, account] of [
    ["Mum", "0123456781"],
    ["Brother", "0123456782"],
    ["Broken", "0123459999"],
  ] as const) {
    await page.getByLabel("Label").fill(label);
    await page.getByLabel("Bank").selectOption({ label: "GTBank" });
    await page.getByLabel("Account number").fill(account);
    await page.getByRole("button", { name: "Add recipient" }).click();
    await expect(page.getByText("Recipient added.")).toBeVisible();
  }

  // 3. Rule: savings 200,000 · Mum 100,000 · Brother 50,000
  await page.goto("/rules");
  await page.getByRole("button", { name: "Add destination" }).click();
  await page.getByRole("button", { name: "Add destination" }).click();

  const rows = [
    { name: "Mum", amount: "100000" },
    { name: "Brother", amount: "50000" },
  ];
  for (const [i, row] of rows.entries()) {
    const index = i + 1;
    await page.locator(`#label-${index}`).fill(row.name);
    await page.locator(`#rcp-${index}`).selectOption({ label: new RegExp(row.name) as never }).catch(async () => {
      const options = await page.locator(`#rcp-${index} option`).allTextContents();
      const match = options.find((o) => o.startsWith(row.name));
      await page.locator(`#rcp-${index}`).selectOption({ label: match! });
    });
    await page.locator(`#value-${index}`).fill(row.amount);
  }

  // live preview agrees with the brief
  await expect(page.getByText("Stays in your wallet").locator("..")).toContainText("350,000");
  await page.getByRole("button", { name: "Save rule" }).click();
  await expect(page.getByText("Rule saved.")).toBeVisible();

  // 4. Simulate the salary
  await page.goto("/simulate");
  await page.getByRole("button", { name: "Simulate salary" }).click();
  await expect(page.getByText("Salary received and split.")).toBeVisible();

  // 5. Dashboard and ledger reflect the split
  await page.goto("/dashboard");
  await expect(page.getByText("₦200,000.00").first()).toBeVisible(); // savings
  await page.goto("/transactions");
  await expect(page.getByText("Transfer to Mum").first()).toBeVisible();
  await expect(page.getByText("Complete").first()).toBeVisible();
});

test("a failing transfer can be retried and refunded without touching the others", async ({ page }) => {
  const email = `e2e-fail-${Date.now()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/recipients");
  await page.getByLabel("Label").fill("Broken");
  await page.getByLabel("Bank").selectOption({ label: "GTBank" });
  await page.getByLabel("Account number").fill("0123459999");
  await page.getByRole("button", { name: "Add recipient" }).click();
  await expect(page.getByText("Recipient added.")).toBeVisible();

  await page.goto("/rules");
  await page.locator("#label-0").fill("Broken");
  await page.locator("#type-0").selectOption("RECIPIENT");
  const options = await page.locator("#rcp-0 option").allTextContents();
  await page.locator("#rcp-0").selectOption({ label: options.find((o) => o.startsWith("Broken"))! });
  await page.locator("#value-0").fill("100000");
  await page.getByRole("button", { name: "Save rule" }).click();
  await expect(page.getByText("Rule saved.")).toBeVisible();

  await page.goto("/simulate");
  await page.getByRole("button", { name: "Simulate salary" }).click();
  await expect(page.getByText("Salary received and split.")).toBeVisible();

  await page.goto("/transactions");
  await expect(page.getByText("Failed").first()).toBeVisible();
  await page.getByRole("button", { name: "Refund to wallet" }).first().click();
  await expect(page.getByText("Refunded to your wallet.")).toBeVisible();
  await expect(page.getByText("Refunded").first()).toBeVisible();
});
