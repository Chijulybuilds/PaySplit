import { expect, test } from "@playwright/test";

test.describe("landing page", () => {
  test("shows the hero and the salary splitting", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "We automate salary partitions that ignite financial clarity.",
    );
    await expect(page.getByRole("link", { name: /Start splitting/ })).toHaveAttribute("href", "/signup");
    await expect(page.getByRole("img", { name: "PaySplit dashboard shown on a laptop" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Contact" })).toHaveCount(0);
  });

  test("protected pages send signed-out visitors to login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  });

  test("sign-up form validates before submitting", async ({ page }) => {
    await page.goto("/signup");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expect(page.getByText("Use at least 8 characters").first()).toBeVisible();
  });

  test("health endpoint responds", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBe(true);
    expect((await res.json()).status).toBe("ok");
  });
});
