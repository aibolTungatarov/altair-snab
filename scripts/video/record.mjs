/*
 * Съёмка сцен демо-ролика в docs/video/raw. Перед запуском: npm run db:reset, npm run build, npm run start.
 * Запуск: node scripts/video/record.mjs
 */
import fs from "node:fs";
import { chromium } from "playwright";
import { BASE, DESKTOP, MOBILE, RAW_DIR, Scene, Track, click, demoLogin, moveTo, scroll, type } from "./lib.mjs";

const stamp = Date.now().toString().slice(-6);
const EMAIL = `technodom-${stamp}@altair-demo.com`;
const PASSWORD = `Demo-${stamp}!a`;

fs.mkdirSync(RAW_DIR, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--force-device-scale-factor=2"] });
const phoneBrowser = await chromium.launch({ channel: "chrome", args: ["--force-device-scale-factor=3"] });
const site = await Track.open(browser, "site", DESKTOP);
const admin = await Track.open(browser, "admin", DESKTOP);
const onec = await Track.open(browser, "onec", DESKTOP);
const phone = await Track.open(phoneBrowser, "phone", MOBILE, { cursor: false });

const wait = (track, ms) => track.page.waitForTimeout(ms);
const go = (track, url) => track.page.goto(`${BASE}${url}`, { waitUntil: "load" });
const soft = async (label, action) => {
  try {
    await action();
  } catch (error) {
    console.warn(`! ${label}: ${String(error.message).split("\n")[0]}`);
  }
};
const toast = (track) => track.page.locator("[data-sonner-toast]").last();
const onecSwitch = async (checked) => {
  await click(onec.page, 'button[role="switch"]');
  await onec.page.locator(`button[role="switch"][aria-checked="${checked}"]`).waitFor();
};

/* Подготовка за кадром */
await demoLogin(admin.page, "admin");
await demoLogin(onec.page, "manager");
await demoLogin(phone.page, "partner");
await go(onec, "/1c/settings");
await onec.page.fill("#latency", "200");
await onec.page.click('button:has-text("Записать")').catch(() => {});
await wait(onec, 1200);
await go(site, "/");
await wait(site, 1500);

/* 1. Корпоративный сайт */
let scene = new Scene("01-site", "Корпоративный сайт", [site]);
await wait(site, 1900);
await scroll(site.page, 1500, 2600);
await wait(site, 700);
scene.caption("Каталог открыт всем: рекомендованные цены и наличие");
await scene.squeeze(async () => {
  await click(site.page, 'header a[href="/catalog"]');
  await site.page.waitForURL(/\/catalog/);
  await site.page.locator('input[name="q"]').waitFor();
}, 1300);
await wait(site, 900);
await type(site.page, 'input[name="q"]', "дрель", 70);
await scene.squeeze(() => site.page.waitForURL(/q=/).catch(() => {}), 900);
await wait(site, 1300);
await scene.squeeze(async () => {
  await click(site.page, site.page.locator('main a[href^="/catalog/"]').first());
  await site.page.locator("text=Цена партнёра — после регистрации").waitFor();
}, 1300);
await wait(site, 500);
scene.caption("Цена партнёра видна только после одобрения заявки");
await scene.zoom(site, site.page.locator("text=Цена партнёра — после регистрации"), { scale: 1.5, hold: 1700 });
await scene.finish(300);

/* 2. Заявка на партнёрство */
await go(site, "/register");
await wait(site, 800);
scene = new Scene("02-register", "Заявка на партнёрство", [site]);
await wait(site, 1900);
await scene.squeeze(async () => {
  await type(site.page, 'input[name="companyName"]', "ООО «ТехноДом»");
  await type(site.page, 'input[name="inn"]', "1660345678");
  await type(site.page, 'input[name="kpp"]', "166001001");
  await type(site.page, 'input[name="legalAddress"]', "420061, г. Казань, ул. Сеченова, д. 17");
  await type(site.page, 'input[name="city"]', "Казань");
  await click(site.page, 'button[role="combobox"]');
  await click(site.page, '[role="option"]:has-text("Розничный магазин")');
}, 4200);
await wait(site, 500);
await click(site.page, 'button:has-text("Далее")');
scene.caption("Два шага: реквизиты компании и контактное лицо");
await scene.squeeze(async () => {
  await type(site.page, 'input[name="fullName"]', "Тимур Галиев");
  await type(site.page, 'input[name="phone"]', "+7 917 300-11-22");
  await type(site.page, 'input[name="email"]', EMAIL);
  await type(site.page, 'input[name="password"]', PASSWORD);
  await type(site.page, 'input[name="passwordConfirm"]', PASSWORD);
  await click(site.page, '[name="consent"], button[role="checkbox"]');
}, 3200);
await wait(site, 400);
await scene.squeeze(async () => {
  await click(site.page, 'button:has-text("Отправить заявку")');
  await site.page.waitForURL(/\/pending/);
  await site.page.locator("text=ТехноДом").first().waitFor();
}, 1400);
scene.caption("Заявка ждёт решения администратора");
await wait(site, 2600);
await scene.finish(300);

/* 3. Модерация в админке */
await go(admin, "/admin/partners?status=pending");
await wait(admin, 900);
scene = new Scene("03-moderation", "Модерация в админке", [admin]);
await wait(admin, 1900);
await scene.squeeze(async () => {
  await click(admin.page, admin.page.locator("tr", { hasText: "ТехноДом" }).locator("a").first());
  await admin.page.locator('button:has-text("Одобрить")').first().waitFor();
}, 1300);
await wait(admin, 1400);
await click(admin.page, admin.page.locator('button:has-text("Одобрить")').first());
await wait(admin, 500);
const discount = admin.page.locator('[role="dialog"] input').last();
await click(admin.page, discount);
await discount.fill("");
await discount.pressSequentially("15", { delay: 160 });
scene.caption("Администратор назначает персональную скидку");
await wait(admin, 1300);
await scene.squeeze(async () => {
  await click(admin.page, admin.page.locator('[role="dialog"] button[type="submit"]').last());
  await toast(admin).waitFor();
}, 1400);
scene.caption("Контрагент сразу создан в 1С");
await scene.zoom(admin, toast(admin), { scale: 1.7, hold: 1700 });
await scene.finish(200);

/* 4. Контрагент создан в 1С */
await go(admin, "/admin/exchange");
await admin.page.locator("tr", { hasText: "Создание контрагента" }).first().waitFor();
await wait(admin, 700);
scene = new Scene("04-counterparty", "Контрагент создан в 1С", [admin]);
await wait(admin, 1900);
await scene.squeeze(async () => {
  await click(admin.page, admin.page.locator("tr", { hasText: "Создание контрагента" }).first().locator("a").first());
  await admin.page.locator("text=Тело запроса").waitFor();
}, 1300);
scene.caption("Сайт → 1С: POST Catalog_Контрагенты, ответ 201");
await wait(admin, 1500);
await soft("прокрутка панели журнала", async () => {
  await moveTo(admin.page, admin.page.locator("text=Заголовки запроса").first());
  await scroll(admin.page, 520, 1100);
});
await scene.zoom(admin, admin.page.locator("text=Тело запроса").first(), { scale: 1.5, hold: 1900, dy: 150 });
await scene.finish(200);

/* 5. Партнёрские цены */
await go(site, "/portal/catalog?stock=1");
await site.page.locator('button[aria-label^="Добавить в корзину"]').first().waitFor();
await wait(site, 800);
scene = new Scene("05-prices", "Партнёрские цены", [site]);
await wait(site, 1900);
scene.caption("Ваша цена = РРЦ минус скидка компании 15 %");
await scene.zoom(site, site.page.locator('th:has-text("Ваша цена")'), { scale: 1.6, hold: 1900, dx: -120, dy: 130 });
const plus = site.page.locator('button[aria-label="Увеличить количество"]');
const addButtons = site.page.locator('button[aria-label^="Добавить в корзину"]:not([disabled])');
await click(site.page, plus.nth(0));
await click(site.page, addButtons.nth(0));
await wait(site, 700);
await click(site.page, addButtons.nth(2));
await wait(site, 700);
await click(site.page, addButtons.nth(4));
await wait(site, 600);
scene.caption("Корзина в шапке обновляется сразу");
await scene.zoom(site, site.page.locator('header a[href="/portal/cart"]').first(), { scale: 1.7, hold: 1400 });
await scene.finish(200);

/* 6. Корзина и заказ */
await go(site, "/portal/cart");
await site.page.locator('button:has-text("Отправить заказ")').waitFor();
await wait(site, 800);
scene = new Scene("06-order", "Корзина и заказ", [site]);
await wait(site, 1900);
scene.caption("Итоги: сумма по РРЦ, скидка и сумма к оплате");
await wait(site, 1500);
await soft("дата доставки", async () => {
  const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  await click(site.page, 'input[name="desiredDate"]');
  await site.page.fill('input[name="desiredDate"]', date);
});
await type(site.page, 'textarea[name="comment"]', "Позвонить за час до доставки", 30);
await wait(site, 500);
await scene.squeeze(async () => {
  await click(site.page, 'button:has-text("Отправить заказ")');
  await site.page.waitForURL(/\/portal\/orders\/[0-9a-f-]{36}/);
  await site.page.locator("text=/АС00-\\d{6}/").first().waitFor();
}, 1500);
const orderUrl = site.page.url().split("?")[0];
const orderNumber = (await site.page.locator("main").innerText()).match(/ЗП-\d{6}/)[0];
await wait(site, 900);
scene.caption("Заказ принят в 1С: у него уже есть номер документа");
await scene.zoom(site, site.page.locator("text=Номер документа").first(), { scale: 1.45, hold: 1800, dx: 60 });
await scene.finish(200);

/* 7. Заказ в 1С */
await go(onec, "/1c");
await onec.page.locator("tr", { hasText: orderNumber }).waitFor();
await wait(onec, 800);
scene = new Scene("07-onec", "Заказ в 1С", [onec]);
await wait(onec, 1900);
scene.caption("Новый документ появился в списке сам, выделен жирным");
await moveTo(onec.page, onec.page.locator("tr", { hasText: orderNumber }).locator("a").first());
await wait(onec, 1500);
await scene.squeeze(async () => {
  await click(onec.page, onec.page.locator("tr", { hasText: orderNumber }).locator("a").first());
  await onec.page.locator('button:has-text("Взять в работу")').waitFor();
}, 1300);
await wait(onec, 1600);
scene.caption("Менеджер работает в привычном интерфейсе 1С");
await scene.squeeze(async () => {
  await click(onec.page, 'button:has-text("Взять в работу")');
  await onec.page.locator('button:has-text("Отгрузить"):not([disabled])').waitFor();
}, 1400);
await wait(onec, 1800);
await scene.finish(200);

/* 8. Статус вернулся на сайт: две дорожки */
await site.page.goto(orderUrl, { waitUntil: "load" });
await site.page.locator("text=В работе").first().waitFor();
await site.page.mouse.move(-50, -50);
await wait(site, 800);
scene = new Scene("08-status", "Статус вернулся на сайт", [onec, site]);
scene.layout = "split";
await wait(onec, 1900);
scene.caption("Слева менеджер отгружает заказ в 1С");
await scene.squeeze(async () => {
  await click(onec.page, 'button:has-text("Отгрузить")');
  await onec.page.locator('button:has-text("Закрыть"):not([disabled])').waitFor();
}, 1400);
await scene.squeeze(() => site.page.locator("text=Отгружен").first().waitFor(), 1500);
scene.caption("Справа статус обновился сам, без перезагрузки");
await scene.zoom(site, site.page.locator("text=Статус заказа").first(), { scale: 1.5, hold: 2200, dx: 330, dy: 90 });
await scene.finish(200);

/* 9. Прозрачный обмен */
await go(admin, "/admin/exchange");
await admin.page.locator("tr", { hasText: orderNumber }).first().waitFor();
await admin.page.mouse.move(700, 500);
await wait(admin, 700);
scene = new Scene("09-journal", "Прозрачный обмен", [admin]);
await wait(admin, 1900);
scene.caption("Все запросы обеих сторон: направление, код, время ответа");
await wait(admin, 1100);
await soft("фильтр направления", async () => {
  await click(admin.page, '[aria-label="Направление"]');
  await scene.squeeze(async () => {
    await click(admin.page, '[role="option"]:has-text("1С → сайт")');
    await admin.page.waitForURL(/direction=/);
  }, 1200);
});
await wait(admin, 900);
await scene.squeeze(async () => {
  await click(admin.page, admin.page.locator("tr", { hasText: orderNumber }).first().locator("a").first());
  await admin.page.locator("text=Тело запроса").waitFor();
}, 1300);
scene.caption("1С → сайт: вебхук со статусом заказа");
await soft("прокрутка панели журнала", async () => {
  await moveTo(admin.page, admin.page.locator("text=Заголовки запроса").first());
  await scroll(admin.page, 520, 1000);
});
await scene.zoom(admin, admin.page.locator("text=Тело запроса").first(), { scale: 1.5, hold: 1700, dy: 150 });
await scene.finish(200);

/* 10. Отказоустойчивость */
await go(site, "/portal/catalog?stock=1");
for (const index of [1, 3]) {
  await site.page.locator('button[aria-label^="Добавить в корзину"]:not([disabled])').nth(index).click();
  await wait(site, 900);
}
await go(site, "/portal/cart");
await site.page.locator('button:has-text("Отправить заказ")').waitFor();
await go(onec, "/1c/settings");
await wait(onec, 800);
scene = new Scene("10a-failure", "Отказоустойчивость", [onec]);
await wait(onec, 1900);
scene.caption("Выключаем 1С: имитация регламентного обновления");
await scene.squeeze(() => onecSwitch("false"), 1300);
await wait(onec, 1700);
await scene.finish(200);

scene = new Scene("10b-failure", null, [site]);
await wait(site, 900);
await scene.squeeze(async () => {
  await click(site.page, 'button:has-text("Отправить заказ")');
  await site.page.waitForURL(/\/portal\/orders\/[0-9a-f-]{36}/);
  await site.page.locator("text=/задерживается/").first().waitFor();
}, 1500);
const failedNumber = (await site.page.locator("main").innerText()).match(/ЗП-\d{6}/)[0];
scene.caption("1С недоступна, но заказ сохранён на сайте");
await scene.zoom(site, site.page.locator("text=/задерживается/").first(), { scale: 1.3, hold: 1700, dx: -120 });
await scene.finish(200);

await go(admin, "/admin/exchange?status=error");
await admin.page.locator("tr", { hasText: failedNumber }).first().waitFor();
await onecSwitch("true");
await admin.page.mouse.move(760, 620);
await wait(admin, 700);
scene = new Scene("10c-failure", null, [admin]);
await wait(admin, 700);
scene.caption("В журнале ошибка 503 — запрос можно повторить");
await scene.zoom(admin, admin.page.locator("tr", { hasText: failedNumber }).first(), { scale: 1.45, hold: 1600 });
await scene.squeeze(async () => {
  await click(admin.page, admin.page.locator("tr", { hasText: failedNumber }).first().locator("a").first());
  await admin.page.locator('button:has-text("Повторить")').waitFor();
}, 1200);
await wait(admin, 800);
await scene.squeeze(async () => {
  await click(admin.page, 'button:has-text("Повторить")');
  await toast(admin).waitFor();
}, 1500);
scene.caption("1С снова доступна: «Повторить» — и документ создан");
await wait(admin, 1900);
await scene.squeeze(async () => {
  await go(admin, "/admin/exchange");
  await admin.page.locator("tr", { hasText: failedNumber }).first().waitFor();
}, 700);
scene.caption("Попытка 2 успешна, в 1С ровно один документ");
await scene.zoom(admin, admin.page.locator("tr", { hasText: failedNumber }).first(), { scale: 1.45, hold: 1900 });
await scene.finish(200);

/* 11. Цены и остатки из 1С */
await go(onec, "/1c/products");
await onec.page.locator('button:has-text("Смоделировать изменения")').waitFor();
await wait(onec, 800);
scene = new Scene("11a-catalog", "Цены и остатки из 1С", [onec]);
await wait(onec, 1900);
await scene.squeeze(async () => {
  await click(onec.page, 'button:has-text("Смоделировать изменения")');
  await onec.page.locator("[data-sonner-toast]", { hasText: "Изменены" }).waitFor();
}, 1300);
scene.caption("В 1С изменились цены и остатки");
await wait(onec, 1900);
await scene.squeeze(async () => {
  await click(onec.page, 'button:has-text("Выгрузить цены и остатки на сайт")');
  await onec.page.locator("[data-sonner-toast]", { hasText: "Выгружено на сайт" }).waitFor();
}, 1400);
scene.caption("1С → сайт: выгрузка по кнопке или по расписанию");
await scene.zoom(onec, onec.page.locator("[data-sonner-toast]", { hasText: "Выгружено на сайт" }).first(), { scale: 1.6, hold: 1600 });
await scene.finish(200);

await go(site, "/portal/catalog");
await site.page.locator('button[aria-label^="Добавить в корзину"]').first().waitFor();
await site.page.mouse.move(900, 520);
scene = new Scene("11b-catalog", null, [site]);
await wait(site, 600);
scene.caption("Каталог кабинета уже показывает новые цены и остатки");
await scroll(site.page, 600, 1800);
await wait(site, 1500);
await scene.finish(200);

/* 12. Адаптив */
await go(phone, "/portal/catalog");
await wait(phone, 1200);
scene = new Scene("12-mobile", "Адаптив", [phone]);
scene.layout = "phone";
await wait(phone, 900);
await scroll(phone.page, 620, 2200);
await wait(phone, 900);
await scene.finish(200);

/* Для вертикальной версии: заказ с телефона и статус из 1С */
await go(phone, "/portal/catalog?stock=1");
await phone.page.locator('button[aria-label^="Добавить в корзину"]:visible').first().waitFor();
await wait(phone, 900);
scene = new Scene("v1-phone-order", "Заказ с телефона", [phone]);
scene.layout = "phone";
await wait(phone, 1500);
const phoneAdd = phone.page.locator('button[aria-label^="Добавить в корзину"]:not([disabled]):visible');
await phoneAdd.nth(0).click();
await wait(phone, 1000);
await scroll(phone.page, 430, 900);
await phoneAdd.nth(2).click();
await wait(phone, 900);
scene.caption("Цены партнёра и остатки — в телефоне");
await scene.squeeze(async () => {
  await go(phone, "/portal/cart");
  await phone.page.locator('button:has-text("Отправить заказ")').waitFor();
}, 800);
await wait(phone, 1200);
await scroll(phone.page, 1400, 1800);
await wait(phone, 500);
await scene.squeeze(async () => {
  await phone.page.locator('button:has-text("Отправить заказ"):visible').first().click();
  await phone.page.waitForURL(/\/portal\/orders\/[0-9a-f-]{36}/);
  await phone.page.locator("text=/АС00-\\d{6}/").first().waitFor();
}, 1500);
const phoneOrder = (await phone.page.locator("main").innerText()).match(/ЗП-\d{6}/)[0];
scene.caption("Заказ сразу получил номер документа 1С");
await wait(phone, 2600);
await scene.finish(200);

await go(onec, "/1c");
await onec.page.locator("tr", { hasText: phoneOrder }).locator("a").first().click();
await onec.page.locator('button:has-text("Взять в работу")').waitFor();
await wait(onec, 700);
scene = new Scene("v2-onec-ship", "Менеджер в 1С", [onec]);
await wait(onec, 1500);
await scene.squeeze(async () => {
  await click(onec.page, 'button:has-text("Взять в работу")');
  await onec.page.locator('button:has-text("Отгрузить"):not([disabled])').waitFor();
}, 1300);
await wait(onec, 700);
scene.caption("«Взять в работу», «Отгрузить» — в 1С");
await scene.squeeze(async () => {
  await click(onec.page, 'button:has-text("Отгрузить")');
  await onec.page.locator('button:has-text("Закрыть"):not([disabled])').waitFor();
}, 1300);
await wait(onec, 1500);
await scene.finish(200);

scene = new Scene("v3-phone-status", "Статус в кабинете", [phone]);
scene.layout = "phone";
await scene.squeeze(() => phone.page.locator("text=Отгружен").first().waitFor(), 1200);
scene.caption("Статус пришёл из 1С без перезагрузки");
await wait(phone, 3000);
await scene.finish(200);

await browser.close();
await phoneBrowser.close();
console.log(`Сцены записаны: ${RAW_DIR}`);
