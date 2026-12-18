/*
 * Видео сквозного сценария: node scripts/demo-video.mjs [baseUrl]. После записи выполните npm run db:reset.
 * Кадры снимаются скриншотами и склеиваются системным ffmpeg (должен быть в PATH).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const BASE = (process.argv[2] || process.env.DEMO_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const OUT = path.join(import.meta.dirname, "..", "docs", "video");
const SIZE = { width: 1280, height: 720 };
const HIDE_DEV = "nextjs-portal{display:none!important}";

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1.5 });
await context.addInitScript((css) => {
  document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
  });
}, HIDE_DEV);
const page = await context.newPage();
page.setDefaultTimeout(60000);

const framesDir = fs.mkdtempSync(path.join(os.tmpdir(), "altair-video-"));
const frames = [];
let recording = true;
const recorder = (async () => {
  while (recording) {
    const file = path.join(framesDir, `${String(frames.length).padStart(5, "0")}.jpg`);
    const at = Date.now();
    const saved = await page.screenshot({ path: file, type: "jpeg", quality: 88 }).then(() => true).catch(() => false);
    if (saved) frames.push({ file, at });
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
})();

const pause = (ms = 1800) => page.waitForTimeout(ms);
const go = async (url, ms) => {
  await page.goto(`${BASE}${url}`, { waitUntil: "load" });
  await pause(ms);
};
const signIn = async (role) => {
  await context.clearCookies();
  await go("/login", 1200);
  await page.click(`[data-demo="${role}"]`);
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  await pause();
};

await go("/", 2200);
await page.mouse.wheel(0, 900);
await pause(1500);
await go("/catalog", 2200);

await signIn("partner");
await go("/portal/catalog?stock=1", 1500);
const add = page.locator('button[aria-label^="Добавить в корзину"]:not([disabled])');
for (const index of [0, 3, 7]) {
  await add.nth(index).click();
  await pause(1300);
}
await go("/portal/cart", 2200);
await page.click('button:has-text("Отправить заказ")');
await page.waitForURL(/\/portal\/orders\/[0-9a-f-]{36}/);
await page.locator("text=/АС00-\\d{6}/").first().waitFor();
const orderUrl = page.url().split("?")[0];
const number = (await page.locator("main").innerText()).match(/ЗП-\d{6}/)[0];
await pause(3000);

await signIn("manager");
await page.locator("tr", { hasText: number }).locator("a").first().click();
await page.waitForURL(/\/1c\/orders\//);
await pause(2000);
await page.click('button:has-text("Взять в работу")');
await page.locator('button:has-text("Отгрузить"):not([disabled])').waitFor();
await pause(1500);
await page.click('button:has-text("Отгрузить")');
await page.locator('button:has-text("Закрыть"):not([disabled])').waitFor();
await pause(2200);

await signIn("partner");
await page.goto(orderUrl);
await page.locator("text=Отгружен").first().waitFor();
await pause(3500);

await signIn("admin");
await go("/admin/exchange", 2500);
await page.locator("tr", { hasText: number }).first().locator("a").first().click();
await pause(3500);

recording = false;
await recorder;
await browser.close();

const list = frames
  .map((frame, index) => {
    const next = frames[index + 1]?.at ?? frame.at + 1500;
    return `file '${frame.file}'\nduration ${((next - frame.at) / 1000).toFixed(3)}`;
  })
  .concat(`file '${frames.at(-1).file}'`)
  .join("\n");
const listFile = path.join(framesDir, "frames.txt");
fs.writeFileSync(listFile, list);
const target = path.join(OUT, "demo.mp4");
execFileSync(
  "ffmpeg",
  ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-vf", "fps=25,scale=1920:1080:flags=lanczos",
   "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-movflags", "+faststart", target],
  { stdio: "inherit" },
);
fs.rmSync(framesDir, { recursive: true, force: true });
console.log(`Готово: ${target}`);
