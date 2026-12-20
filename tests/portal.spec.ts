import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("Кабинет покупателя", async ({ page }) => {
  await page.goto("./");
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
  await page.locator(".payer").click();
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
