import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const url = process.env.SAKA_URL || "http://127.0.0.1:3163/";
const db = JSON.parse(fs.readFileSync("data/snapshot.json"));
const yr = Math.max(...db.crops.filter((t) => !t.q).map((t) => t.y));
const browser = await chromium.launch({ channel: "chrome", headless: true });
fs.mkdirSync(".work", { recursive: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 960 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => {
  console.error(e);
  errors.push(String(e));
});
page.on("console", (msg) => {
  if (msg.type() === "error") console.log("console", msg.text().slice(0, 200));
});
page.setDefaultTimeout(12500);
const btn = (name) => page.getByRole("button", { name, exact: true });
const select = (label, val) =>
  page.getByLabel(label, { exact: true }).selectOption(val);
const visit = async (id) => {
  await page.locator('nav a[href="#' + id + '"]').click();
  await page
    .locator('nav a[aria-current][href="#' + id + '"]')
    .waitFor({ state: "attached" });
};
const shot = async (name) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: ".work/" + name + ".png", fullPage: true });
};
async function exportFile(format, name = "sample") {
  await btn("Export report").click();
  const download = page.waitForEvent("download");
  await page
    .locator("button.download")
    .nth(format === "xlsx" ? 0 : 1)
    .click();
  await (await download).saveAs(".work/" + name + "." + format);
  await page.locator("dialog").waitFor({ state: "hidden" });
}
try {
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.locator(".graph svg").first().waitFor();
  await shot("desktop");
  await select("Year", "y2025");
  await exportFile("xlsx", "national");
  await exportFile("pdf", "national");
  await page.setViewportSize({ width: 1280, height: 720 });
  await shot("laptop");
  for (const width of [1024, 768, 375, 844, 390]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 844 });
    if (width === 375) await shot("mobile");
    assert(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      "overflow " + width,
    );
  }
  await page.setViewportSize({ width: 1400, height: 900 });
  await btn("Bar chart · Production trends").click();
  await btn("Table view · Production trends").click();
  await page.locator(".plotTable tr").first().waitFor();
  await select("Crop", "rice");
  await select("Region", "r03");
  await select("Year", "y2024");
  await page
    .getByRole("heading", { name: "Central Luzon", exact: true })
    .waitFor();
  await exportFile("xlsx");
  await exportFile("pdf");
  await visit("production");
  await page.getByText("Yield per hectare", { exact: true }).waitFor();
  await visit("prices");
  await page.getByText("Annual prices", { exact: true }).waitFor();
  await visit("rainfall");
  await page.getByText("Monthly rainfall", { exact: true }).waitFor();
  await visit("map");
  await btn("Zoom in").click();
  await btn("Zoom out").click();
  await page
    .locator('.mapArea path[aria-label^="Cagayan Valley"]')
    .press("Enter");
  assert.equal(
    await page.getByLabel("Region", { exact: true }).inputValue(),
    "r02",
  );
  await visit("forecasts");
  await select("Region", "r00");
  await select("Crop", "both");
  await select("Forecast series", "yellow");
  await page
    .getByRole("cell", { name: "Previous month", exact: true })
    .waitFor();
  await shot("forecast");
  await exportFile("xlsx", "models");
  await visit("explorer");
  await select("Year", "y2025");
  await select("Dataset", "2");
  await page.getByLabel("Search records").fill("Philippines");
  assert.equal(await page.locator("tbody tr").count(), 12);
  await visit("sources");
  await page.getByText("Source register").waitFor();
  await visit("overview");
  await page.setViewportSize({ width: 375, height: 812 });
  await btn("Toggle navigation").click();
  await visit("forecasts");
  await page.locator(".prediction").waitFor();
  await btn("Export report").click();
  await btn("Close").click();
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.equal(errors.length, 0);
  console.log("Dashboard tests passed, latest annual release:", yr);
} finally {
  await browser.close();
}
