/* Общие части съёмки и монтажа демо-ролика. */
import fs from "node:fs";
import path from "node:path";

export const ROOT = path.join(import.meta.dirname, "..", "..");
export const VIDEO_DIR = path.join(ROOT, "docs", "video");
export const RAW_DIR = path.join(VIDEO_DIR, "raw");
export const BASE = (process.env.DEMO_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
export const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
export const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: false };

/** Курсор и подсветка щелчка: в записи экрана системного курсора нет. */
const CURSOR_SCRIPT = `(() => {
  if (window.top !== window) return;
  const KEY = "__demoCursor";
  const mount = () => {
    if (document.getElementById(KEY)) return;
    const style = document.createElement("style");
    style.textContent = [
      "nextjs-portal{display:none!important}",
      "#" + KEY + "{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:26px;height:26px;will-change:transform}",
      "#" + KEY + " i{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:rgba(249,115,22,.38);opacity:0;transform:scale(.3)}",
      "#" + KEY + ".down i{animation:demoClick .5s ease-out}",
      "@keyframes demoClick{0%{opacity:.95;transform:scale(.3)}100%{opacity:0;transform:scale(1.9)}}"
    ].join("");
    const cursor = document.createElement("div");
    cursor.id = KEY;
    cursor.innerHTML = '<i></i><svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2.5v17.2l4.9-4.4 3 6.6 2.9-1.3-3-6.5 6.6-.4z" fill="#111827" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.append(style, cursor);
    const place = (x, y) => { cursor.style.transform = "translate(" + x + "px," + y + "px)"; };
    try { const saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); place(saved ? saved[0] : -60, saved ? saved[1] : -60); } catch { place(-60, -60); }
    document.addEventListener("mousemove", (event) => {
      place(event.clientX, event.clientY);
      try { sessionStorage.setItem(KEY, JSON.stringify([event.clientX, event.clientY])); } catch {}
    }, true);
    document.addEventListener("mousedown", () => { cursor.classList.remove("down"); void cursor.offsetWidth; cursor.classList.add("down"); }, true);
  };
  if (document.documentElement && document.readyState !== "loading") mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();`;

/** Дорожка: поток кадров одной страницы через CDP screencast. */
export class Track {
  constructor(name, page, cdp) {
    this.name = name;
    this.page = page;
    this.cdp = cdp;
    this.last = null;
    this.scene = null;
  }

  static async open(browser, name, options, { cursor = true } = {}) {
    const context = await browser.newContext({ locale: "ru-RU", timezoneId: "Europe/Moscow", ...options });
    if (cursor) await context.addInitScript(CURSOR_SCRIPT);
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    const cdp = await context.newCDPSession(page);
    const track = new Track(name, page, cdp);
    cdp.on("Page.screencastFrame", (frame) => {
      track.last = Buffer.from(frame.data, "base64");
      if (track.scene) track.scene.push(track, track.last);
      cdp.send("Page.screencastFrameAck", { sessionId: frame.sessionId }).catch(() => {});
    });
    const { width, height } = options.viewport;
    const scale = options.deviceScaleFactor ?? 1;
    await cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 88,
      everyNthFrame: 1,
      maxWidth: Math.round(width * scale),
      maxHeight: Math.round(height * scale),
    });
    return track;
  }
}

/** Сцена: кадры одной или двух дорожек, подписи и наезды на общей шкале времени со сжатием ожиданий. */
export class Scene {
  constructor(id, title, tracks) {
    this.id = id;
    this.title = title;
    this.tracks = tracks;
    this.dir = path.join(RAW_DIR, id);
    fs.rmSync(this.dir, { recursive: true, force: true });
    fs.mkdirSync(this.dir, { recursive: true });
    this.frames = Object.fromEntries(tracks.map((track) => [track.name, []]));
    this.captions = [];
    this.zooms = [];
    this.offset = 0;
    this.origin = Date.now();
    for (const track of tracks) {
      track.scene = this;
      if (track.last) this.push(track, track.last);
    }
  }

  now() {
    return Date.now() - this.origin - this.offset;
  }

  push(track, buffer) {
    const list = this.frames[track.name];
    const file = path.join(this.dir, `${track.name}-${String(list.length).padStart(5, "0")}.jpg`);
    fs.writeFileSync(file, buffer);
    list.push({ file, t: this.now() });
  }

  /** Подпись в нижней трети. */
  caption(text, ms = 2800) {
    this.captions.push({ text, t: this.now(), d: ms });
  }

  /** Плавный наезд на элемент; возвращается после отъезда. */
  async zoom(track, locator, { scale = 1.6, hold = 1800, dx = 0, dy = 0 } = {}) {
    const box = await locator.boundingBox().catch(() => null);
    if (!box) return;
    const view = track.page.viewportSize();
    this.zooms.push({
      track: track.name,
      t: this.now(),
      d: hold + 1200,
      scale,
      cx: Math.min(1, Math.max(0, (box.x + box.width / 2 + dx) / view.width)),
      cy: Math.min(1, Math.max(0, (box.y + box.height / 2 + dy) / view.height)),
    });
    await track.page.waitForTimeout(hold + 1200);
  }

  /** Выполняет действие; если оно длилось дольше maxMs, сжимает этот отрезок записи до maxMs. */
  async squeeze(action, maxMs = 1200) {
    const start = this.now();
    const result = await action();
    const end = this.now();
    const length = end - start;
    if (length > maxMs) {
      const factor = maxMs / length;
      const remap = (item) => {
        if (item.t >= start) item.t = start + (item.t - start) * factor;
      };
      Object.values(this.frames).flat().forEach(remap);
      this.captions.forEach(remap);
      this.zooms.forEach(remap);
      this.offset += length - maxMs;
    }
    return result;
  }

  async finish(tailMs = 900) {
    await this.tracks[0].page.waitForTimeout(tailMs);
    const duration = this.now();
    for (const track of this.tracks) track.scene = null;
    const meta = {
      id: this.id,
      title: this.title,
      duration,
      layout: this.layout ?? "window",
      frames: this.frames,
      captions: this.captions,
      zooms: this.zooms,
    };
    fs.writeFileSync(path.join(this.dir, "scene.json"), JSON.stringify(meta));
    const counts = Object.entries(this.frames).map(([name, list]) => `${name}: ${list.length}`).join(", ");
    console.log(`✓ ${this.id} «${this.title}» — ${(duration / 1000).toFixed(1)} с, кадров ${counts}`);
    return meta;
  }
}

/* Действия «как у человека». */

export async function moveTo(page, locator) {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 22 });
  await page.waitForTimeout(140);
}

export async function click(page, target, options = {}) {
  const locator = typeof target === "string" ? page.locator(target).first() : target;
  await locator.waitFor({ state: "visible" });
  await moveTo(page, locator);
  await locator.click(options);
  await page.waitForTimeout(220);
}

export async function type(page, target, text, delay = 28) {
  const locator = typeof target === "string" ? page.locator(target).first() : target;
  await click(page, locator);
  await locator.pressSequentially(text, { delay });
  await page.waitForTimeout(120);
}

export async function scroll(page, dy, ms = 1200) {
  const steps = Math.max(8, Math.round(ms / 16));
  let done = 0;
  for (let i = 1; i <= steps; i += 1) {
    const eased = 0.5 - Math.cos((Math.PI * i) / steps) / 2;
    const target = Math.round(dy * eased);
    await page.mouse.wheel(0, target - done);
    done = target;
    await page.waitForTimeout(16);
  }
}

export async function demoLogin(page, role) {
  await page.goto(`${BASE}/login`, { waitUntil: "load" });
  await click(page, `[data-demo="${role}"]`);
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

export function readScenes() {
  return fs
    .readdirSync(RAW_DIR)
    .filter((name) => fs.existsSync(path.join(RAW_DIR, name, "scene.json")))
    .sort()
    .map((name) => JSON.parse(fs.readFileSync(path.join(RAW_DIR, name, "scene.json"), "utf8")));
}
