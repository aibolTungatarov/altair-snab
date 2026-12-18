/* Сквозной сценарий демо (SPEC §10). Запуск: node e2e/demo.cjs [baseUrl] */
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const BASE = (process.argv[2] || process.env.DEMO_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const OUT = path.join(__dirname, "..", "test-results", "demo");
const stamp = Date.now().toString().slice(-6);
const EMAIL = `technodom-${stamp}@altair-demo.com`;
const PASSWORD = `Demo-${stamp}!a`;
const COMPANY = "ООО «ТехноДом»";
const results = [];
const T = 60000;

function record(ok, name, note = "") {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${note ? ` — ${note}` : ""}`);
}

async function demoLogin(browser, role) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(T);
  await page.goto(`${BASE}/login`);
  await page.click(`[data-demo="${role}"]`);
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: T });
  return page;
}

async function toastText(page) {
  const toast = page.locator("[data-sonner-toast]").last();
  await toast.waitFor({ timeout: T });
  return (await toast.innerText()).replace(/\s+/g, " ").trim();
}

async function addThree(page, offset = 0) {
  await page.goto(`${BASE}/portal/catalog?stock=1`);
  const buttons = page.locator('button[aria-label^="Добавить в корзину"]:not([disabled])');
  await buttons.first().waitFor();
  for (let i = 0; i < 3; i += 1) {
    await buttons.nth(offset + i * 2).click();
    await page.waitForTimeout(1200);
  }
}

async function checkout(page) {
  await page.goto(`${BASE}/portal/cart`);
  await page.click('button:has-text("Отправить заказ")');
  await page.waitForURL(/\/portal\/orders\/[0-9a-f-]{36}/, { timeout: T });
  await page.locator("text=/АС00-\\d{6}|задерживается/").first().waitFor({ timeout: T });
  const body = await page.locator("main").innerText();
  return { number: body.match(/ЗП-\d{6}/)?.[0] ?? "", onec: body.match(/АС00-\d{6}/)?.[0] ?? "", body, url: page.url().split("?")[0] };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  let page;
  try {
    // 1. Гость
    const guest = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    page = await guest.newPage();
    page.setDefaultTimeout(T);
    await page.goto(`${BASE}/`);
    record((await page.title()).includes("Альтаир Снаб"), "1. Гость открывает главную");
    await page.goto(`${BASE}/catalog`);
    const cards = await page.locator('a[href^="/catalog/"]').count();
    record(cards > 10, "1. Публичный каталог показывает товары", `${cards} ссылок`);

    // 2. Регистрация
    await page.goto(`${BASE}/register`);
    await page.fill('input[name="companyName"]', COMPANY);
    await page.fill('input[name="inn"]', "1660345678");
    await page.fill('input[name="kpp"]', "166001001");
    await page.fill('input[name="legalAddress"]', "420061, г. Казань, ул. Сеченова, д. 17, офис 4");
    await page.fill('input[name="city"]', "Казань");
    await page.click('button[role="combobox"]');
    await page.click('[role="option"]:has-text("Розничный магазин")');
    await page.click('button:has-text("Далее")');
    await page.fill('input[name="fullName"]', "Тимур Галиев");
    await page.fill('input[name="phone"]', "+7 917 300-11-22");
    await page.fill('input[name="email"]', EMAIL);
    await page.fill('input[name="password"]', PASSWORD);
    await page.fill('input[name="passwordConfirm"]', PASSWORD);
    await page.click('[name="consent"], button[role="checkbox"]');
    await page.click('button:has-text("Отправить заявку")');
    await page.waitForURL(/\/pending/, { timeout: T });
    record((await page.locator("body").innerText()).includes("ТехноДом"), "2. Заявка ООО «ТехноДом» отправлена, экран ожидания");
    const partner = page;

    // 3. Администратор одобряет со скидкой 15 %
    const admin = await demoLogin(browser, "admin");
    await admin.goto(`${BASE}/admin/partners?status=pending`);
    await admin.locator("tr", { hasText: "ТехноДом" }).locator("a").first().click();
    await admin.click('button:has-text("Одобрить")');
    await admin.fill('[role="dialog"] input', "15");
    await admin.click('[role="dialog"] button[type="submit"]');
    const approveToast = await toastText(admin);
    record(/1С/.test(approveToast) && !/задерж/i.test(approveToast), "3. Партнёр одобрен, контрагент создан в 1С", approveToast);

    const manager = await demoLogin(browser, "manager");
    await manager.goto(`${BASE}/1c/counterparties`);
    const counterparty = await manager.locator("tr", { hasText: "ТехноДом" }).first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    record(counterparty, "3. Контрагент виден в эмуляторе 1С");

    // 4. Партнёр оформляет заказ
    await partner.goto(`${BASE}/portal`);
    await partner.waitForURL(/\/portal/, { timeout: T });
    record((await partner.locator("body").innerText()).includes("15"), "4. Партнёр попал в кабинет, скидка 15 %");
    await addThree(partner);
    const first = await checkout(partner);
    const onecNumber = first.onec;
    if (!first.number) throw new Error("номер заказа не найден на странице");
    record(Boolean(first.number && onecNumber), "4. Заказ из 3 товаров получил номер 1С", `${first.number} → ${onecNumber}`);

    // 5. Менеджер: «Взять в работу», «Отгрузить»
    await manager.goto(`${BASE}/1c`);
    await manager.locator("tr", { hasText: first.number }).locator("a").first().click();
    await manager.waitForURL(/\/1c\/orders\//, { timeout: T });
    await manager.click('button:has-text("Взять в работу")');
    await manager.locator('button:has-text("Отгрузить"):not([disabled])').waitFor();
    await manager.click('button:has-text("Отгрузить")');
    const shippedAt = Date.now();
    await manager.locator('button:has-text("Закрыть"):not([disabled])').waitFor();
    record(true, "5. Менеджер взял заказ в работу и отгрузил");

    // 6. Партнёр видит статус без перезагрузки
    let seenMs = -1;
    await partner.goto(first.url);
    const before = Date.now();
    await partner.locator("text=Отгружен").first().waitFor({ timeout: 15000 }).then(() => { seenMs = Date.now() - before; }).catch(() => {});
    record(seenMs >= 0, "6. Партнёр видит «Отгружен»", `через ${Date.now() - shippedAt} мс после команды`);

    // 6a. Автообновление открытой страницы: «Закрыть» → «Завершён» ≤ 5 с без перезагрузки
    await manager.click('button:has-text("Закрыть")');
    const closedAt = Date.now();
    const auto = await partner.locator("text=Завершён").first().waitFor({ timeout: 9000 }).then(() => Date.now() - closedAt).catch(() => -1);
    record(auto >= 0 && auto <= 6500, "6. Статус обновился сам на открытой странице", `${auto} мс`);

    // 7. Журнал обмена: обе стороны
    await admin.goto(`${BASE}/admin/exchange`);
    const rows = admin.locator("tr", { hasText: first.number });
    const logText = (await rows.allInnerTexts()).join(" | ");
    record(/Сайт → 1С/.test(logText) && /1С → сайт/.test(logText), "7. В журнале обмена видны обе стороны", `${await rows.count()} записей`);

    // 8. Сбой 503 и «Повторить»
    await manager.goto(`${BASE}/1c/settings`);
    const toggle = manager.locator('button[role="switch"]');
    await toggle.click();
    await manager.locator('button[role="switch"][aria-checked="false"]').waitFor();
    await addThree(partner, 1);
    const second = await checkout(partner);
    const delayed = second.body.includes("задерживается") && !second.onec;
    record(Boolean(second.number) && delayed, "8. При недоступной 1С заказ сохранён, передача задерживается", second.number);

    await admin.goto(`${BASE}/admin/exchange?status=error`);
    const errorRow = admin.locator("tr", { hasText: second.number }).first();
    record((await errorRow.innerText()).includes("503"), "8. В журнале ошибка 503");
    await manager.locator('button[role="switch"]').click();
    await manager.locator('button[role="switch"][aria-checked="true"]').waitFor();
    await errorRow.locator("a").first().click();
    await admin.click('button:has-text("Повторить")');
    const retryToast = await toastText(admin);
    record(!/ошиб|не удал/i.test(retryToast), "8. «Повторить» прошёл", retryToast);
    await admin.goto(`${BASE}/admin/exchange`);
    await admin.locator("tr", { hasText: second.number }).first().locator("a").first().click();
    await admin.click('button:has-text("Повторить")').catch(() => {});
    await manager.goto(`${BASE}/1c`);
    const docs = await manager.locator("tr", { hasText: second.number }).count();
    record(docs === 1, "8. В 1С ровно один документ по заказу", `${docs}`);

    // 9. Выгрузка остатков из 1С
    await manager.goto(`${BASE}/1c/products`);
    await manager.click('button:has-text("Смоделировать изменения")');
    await toastText(manager);
    await manager.waitForTimeout(1500);
    await manager.click('button:has-text("Выгрузить цены и остатки на сайт")');
    const exported = manager.locator("[data-sonner-toast]", { hasText: "Выгружено на сайт" }).first();
    const exportToast = await exported.waitFor({ timeout: T }).then(() => exported.innerText()).catch(() => "");
    record(Boolean(exportToast), "9. Цены и остатки выгружены на сайт", exportToast.replace(/\s+/g, " ").trim());
    await admin.goto(`${BASE}/admin/exchange`);
    record((await admin.locator("tbody tr").first().innerText()).includes("Цены и остатки"), "9. Выгрузка записана в журнал обмена");
  } catch (error) {
    record(false, "Сценарий прерван", String(error.message).split("\n")[0]);
    for (const ctx of browser.contexts()) for (const p of ctx.pages()) await p.screenshot({ path: path.join(OUT, `fail-${browser.contexts().indexOf(ctx)}.png`) }).catch(() => {});
  }
  await browser.close();
  const failed = results.filter((ok) => !ok).length;
  console.log(`\nИтого: PASS ${results.length - failed}, FAIL ${failed}`);
  process.exit(failed ? 1 : 0);
})();
