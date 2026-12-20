import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("Кабинет покупателя", async ({ page }) => {
  await page.goto("./#order/853933");
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(10);
  await expect(page.locator(".bill b")).toHaveText("131 786 ₽");
  for (const width of [1440, 1024, 921, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.screenshot({ path: "shots/" + width + ".png" });
  }
  await page.locator("footer button").click();
  await expect(page.getByRole("dialog")).toContainText("buyer@example.com");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /В подборе/ }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("DN160/110");
  await expect(rows).not.toContainText("₽");
  await page.getByRole("button", { name: /Все/ }).click();
  await page.getByRole("textbox").fill("sinikon");
  await expect(rows).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.locator(".download").click();
  expect(
    readFileSync(await (await download).path()).equals(
      readFileSync("data/invoice-demo.pdf"),
    ),
  ).toBe(true);
  for (const id of ["0", "2", "3", "4", "1"]) {
    await page.locator("select").selectOption(id);
    await expect(page.locator(".download")).toHaveCount(id === "0" ? 0 : 1);
    await expect(page.locator(".active")).toHaveCount(id === "4" ? 0 : 1);
  }
});
test("Профиль, история, избранное и черновики", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator(".entry")).toHaveCount(3);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "shots/home" + width + ".png" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.locator(".primary").click();
  await page
    .getByRole("button", { name: "Добавить в избранное" })
    .first()
    .click();
  await page.locator('nav a[href="#favorites"]').click();
  await page.reload();
  await expect(page.locator(".cards article")).toHaveCount(4);
  await page.locator(".cards .fav").first().click();
  await page.getByText("Все в корзину").click();
  await page.getByText(/Сохранить черновик/).click();
  await page.reload();
  await page.getByText(/Черновик от/).click();
  await expect(page.locator(".cartRow")).toHaveCount(3);
  await page.getByText("Удалить черновик").click();
  await page.getByText("Подтвердить удаление").click();
  await page.locator(".entry").first().click();
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await page.getByText("Повторить заявку").click();
  await expect(page.locator(".cartRow")).toHaveCount(3);
  await page.locator('nav a[href="#profile"]').click();
  await page.getByLabel("Имя и фамилия").fill("Иван Иванов");
  await page.getByText("Сохранить", { exact: true }).click();
  await page.reload();
  await expect(page.getByLabel("Имя и фамилия")).toHaveValue("Иван Иванов");
  await page.locator('nav a[href="#documents"]').click();
  await expect(page.locator(".download")).toBeVisible();
});

test("Корзина и создание заявки", async ({ page }) => {
  await page.goto("./");
  await page.getByText("Новая заявка").click();
  await page.locator(".catalogRow .buy").first().click();
  await page.locator(".catalogRow .buy").last().click();
  await page.locator(".cartLink").click();
  await page.reload();
  await expect(page.locator(".cartRow")).toHaveCount(2);
  await page.getByLabel("Увеличить количество").first().click();
  await expect(page.locator(".summaryBox b")).toHaveText("4 076 ₽");
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: "shots/cart" + width + ".png" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.getByLabel("Удалить товар").last().click();
  await expect(page.locator(".cartRow")).toHaveCount(1);
  await page.getByText("Создать заявку").click();
  await expect(page.locator(".notice")).toBeVisible();
  await page.reload();
  await expect(page.locator(".cartRow")).toHaveCount(1);
  await page.locator(".cartLink").click();
  await expect(page.getByText("Корзина пуста")).toBeVisible();
});
test("Наведение и уменьшенное движение", async ({ page }) => {
  await page.goto("./#favorites");
  const card = page.locator(".cards article").first();
  await expect(card).toBeVisible();
  await page.waitForTimeout(900);
  await card.hover();
  await expect
    .poll(() => card.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe("none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await card.hover();
  await expect(card).toHaveCSS("transform", "none");
});
test("Избранное из каталога", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("./#new");
  const hearts = page.locator(".catalogRow .fav");
  await expect(hearts).toHaveCount(10);
  await hearts.nth(1).click();
  await hearts.last().click();
  await expect(page.locator("nav em")).toHaveText("5");
  await page.reload();
  await expect(hearts.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".cartLink em")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.locator('nav a[href="#favorites"]').click();
  const pending = page
    .locator(".cards article")
    .filter({ hasText: "DN160/110" });
  await expect(pending).toContainText("Цена по запросу");
  await pending.locator(".fav").click();
  await page.goto("./#new");
  await expect(hearts.last()).toHaveAttribute("aria-pressed", "false");
  await hearts.nth(1).click();
  await expect(page.locator("nav em")).toHaveText("3");
});
test("Проверка телефона в профиле", async ({ page }) => {
  await page.goto("./#profile");
  const input = page.getByLabel("Телефон");
  const save = page.getByRole("button", { name: "Сохранить" });
  for (const value of [
    "+7 999",
    "8 999 123 45 6",
    "+7 (999) 123-45-678",
    "+1 999 123 4567",
    "9abc",
    "0000000000",
  ]) {
    await input.fill(value);
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await save.click();
    await expect(page.getByText("Изменения сохранены")).not.toBeVisible();
  }
  for (const value of ["89991234567", "9991234567", "+7 (999) 123-45-67"]) {
    await input.fill(value);
    await expect(input).toHaveAttribute("aria-invalid", "false");
    await save.click();
    await expect(page.getByText("Изменения сохранены")).toBeVisible();
    await page.reload();
    await expect(input).toHaveValue("+7 (999) 123-45-67");
  }
  await input.clear();
  await save.click();
  await page.reload();
  await expect(input).toHaveValue("");
});
test("Адреса, плательщик и сохранение данных заявки", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("./#profile");
  await page.getByText("Добавить адрес").click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("Адрес доставки").fill("Учебный город, дом 1");
  await modal.getByText("Сохранить адрес").click();
  await page.getByText("Изменить реквизиты").click();
  await modal.getByLabel("Название организации").fill("ООО Пример");
  await modal.getByText("Сохранить реквизиты").click();
  await page.reload();
  await expect(
    page.getByRole("radio", { name: "Учебный город, дом 1" }),
  ).toBeChecked();
  await expect(page.locator(".settings strong")).toHaveText("ООО Пример");
  await page.goto("./#new");
  await page.locator(".buy").first().click();
  await page.locator(".cartLink").click();
  await expect(
    page.getByRole("radio", { name: "Учебный город, дом 1" }),
  ).toBeChecked();
  await page.getByLabel("Изменить адрес").click();
  await modal.getByLabel("Адрес доставки").fill("Учебный город, дом 2");
  await modal.getByText("Сохранить адрес").click();
  await page.getByText("Создать заявку").click();
  await expect(page.locator(".settings")).toContainText("Учебный город, дом 2");
  await page.locator('nav a[href="#profile"]').click();
  await page.getByLabel("Удалить адрес").click();
  await modal.getByText("Удалить", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "Самовывоз" })).toBeChecked();
  await page.goto("./#created/D-1");
  await expect(page.locator(".settings")).toContainText("Учебный город, дом 2");
  await expect(page.locator(".settings")).toContainText("ООО Пример");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
