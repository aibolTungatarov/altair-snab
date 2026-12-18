/* Скриншоты для портфолио: node scripts/screenshots.mjs [baseUrl]. Нужен запущенный сервер и Google Chrome. */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = (process.argv[2] || process.env.DEMO_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const OUT = path.join(import.meta.dirname, "..", "docs", "screenshots");
const HIDE_DEV = "nextjs-portal{display:none!important}";
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

async function open(browser, options, role) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  if (role) {
    await page.goto(`${BASE}/login`);
    await page.click(`[data-demo="${role}"]`);
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  }
  return page;
}

async function shot(page, name, url, prepare) {
  if (url) await page.goto(`${BASE}${url}`, { waitUntil: "load" });
  if (prepare) await prepare(page);
  await page.addStyleTag({ content: HIDE_DEV });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(`✓ ${name}.png`);
}

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });

const guest = await open(browser, DESKTOP);
await shot(guest, "01-home", "/");
await shot(guest, "02-catalog", "/catalog");
await guest.goto(`${BASE}/catalog?stock=1`);
const productHref = await guest.locator('a[href^="/catalog/"]').first().getAttribute("href");
await shot(guest, "03-product", productHref);
await shot(guest, "04-register", "/register");
await shot(guest, "05-login", "/login");

const partner = await open(browser, DESKTOP, "partner");
await shot(partner, "06-portal", "/portal");
await partner.goto(`${BASE}/portal/catalog?stock=1`);
const add = partner.locator('button[aria-label^="Добавить в корзину"]:not([disabled])');
for (const index of [0, 3, 7]) {
  await add.nth(index).click();
  await partner.waitForTimeout(1200);
}
await shot(partner, "07-portal-catalog", "/portal/catalog");
await shot(partner, "08-cart", "/portal/cart");
await partner.goto(`${BASE}/portal/orders`);
await partner.locator("a", { hasText: "ЗП-001004" }).first().click();
await partner.waitForURL(/\/portal\/orders\/[0-9a-f-]{36}/);
await shot(partner, "09-order");
await partner.goto(`${BASE}/portal/cart`);
for (let left = await partner.locator('button[aria-label^="Удалить"]').count(); left > 0; left -= 1) {
  await partner.locator('button[aria-label^="Удалить"]').first().click();
  await partner.waitForTimeout(900);
}

const admin = await open(browser, DESKTOP, "admin");
await shot(admin, "10-admin", "/admin");
await shot(admin, "11-admin-partners", "/admin/partners");
await admin.goto(`${BASE}/admin/exchange?status=error`);
await admin.locator("tbody tr a").first().click();
await admin.waitForURL(/log=/);
await shot(admin, "12-exchange-log");

const manager = await open(browser, DESKTOP, "manager");
await shot(manager, "13-onec-orders", "/1c");
await manager.locator("tbody tr a").first().click();
await manager.waitForURL(/\/1c\/orders\//);
await shot(manager, "14-onec-document");

const mobileGuest = await open(browser, MOBILE);
await shot(mobileGuest, "m1-home", "/");
const mobilePartner = await open(browser, MOBILE, "partner");
await shot(mobilePartner, "m2-portal-catalog", "/portal/catalog");

const cover = await open(browser, { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
await shot(cover, "cover", "/");

await browser.close();
console.log(`Готово: ${OUT}`);
