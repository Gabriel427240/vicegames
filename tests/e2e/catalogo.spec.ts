import { expect, test } from "@playwright/test";

/** Precisa de banco com o catálogo de demonstração (npm run db:seed:demo). No CI sem banco, pula. */
test.beforeEach(async ({ page }) => {
  await page.goto("/jogos");
  const vazio = await page.getByText("0 jogos encontrados").isVisible();
  test.skip(vazio, "Catálogo vazio (sem banco configurado)");
});

test("filtra por plataforma pela URL", async ({ page }) => {
  await page.goto("/jogos?plataforma=nintendo");
  await expect(page.getByRole("status")).toContainText("encontrado");
  await expect(page.getByRole("link", { name: "Mario Kart 8 Deluxe" })).toBeVisible();
});

test("abre a página do produto e troca de plataforma", async ({ page }) => {
  await page.goto("/jogo/ea-sports-fc-26");
  await expect(page.getByRole("heading", { level: 1, name: "EA Sports FC 26" })).toBeVisible();
  await page.getByRole("link", { name: /Steam/ }).click();
  await expect(page).toHaveURL(/plataforma=steam/);
  await expect(page.getByText("no Pix").first()).toBeVisible();
});

test("busca com autocomplete leva ao jogo", async ({ page }) => {
  await page.goto("/");
  const busca = page.getByRole("combobox", { name: "Buscar jogos" });
  await busca.fill("zelda");
  const opcao = page.getByRole("option", { name: /Zelda/ });
  await expect(opcao).toBeVisible();
  await opcao.click();
  await expect(page).toHaveURL(/\/jogo\/zelda-tears-of-the-kingdom/);
});
