import { expect, test } from "@playwright/test";

test("home carrega com a marca e em português", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Rock Games/);
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("img", { name: "Rock Games" })).toBeVisible();
});
