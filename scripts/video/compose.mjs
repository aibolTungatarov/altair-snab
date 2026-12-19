/*
 * Монтаж демо-ролика из сцен docs/video/raw: рамка окна, титры, подписи, наезды, переходы.
 * Запуск: node scripts/video/compose.mjs [main|vertical|all]. Нужны ffmpeg в PATH, Google Chrome и запущенный сайт (шрифты).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { BASE, RAW_DIR, VIDEO_DIR, readScenes } from "./lib.mjs";

const MODE = process.argv[2] || "all";
const BUILD = path.join(RAW_DIR, "_build");
const FPS = 30;
const XFADE = 0.35;
const NAVY = "#0F2A4A";
const ORANGE = "#F97316";
const RAMP = 0.6;

fs.mkdirSync(BUILD, { recursive: true });

/* ---------- Графика: рендер HTML в PNG через страницу сайта (её шрифты Manrope и Inter) ---------- */

const browser = await chromium.launch({ channel: "chrome", args: ["--force-device-scale-factor=1"] });
const artPage = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await artPage.goto(`${BASE}/login`, { waitUntil: "load" });

async function png(name, width, height, html) {
  const file = path.join(BUILD, `${name}.png`);
  await artPage.setViewportSize({ width, height });
  await artPage.evaluate(
    ({ html, width, height }) => {
      document.documentElement.style.cssText = "background:transparent!important";
      document.body.className = "";
      document.body.style.cssText = `margin:0;background:transparent!important;width:${width}px;height:${height}px;overflow:hidden;position:relative;font-family:var(--font-inter),sans-serif`;
      document.body.innerHTML = html;
    },
    { html, width, height },
  );
  await artPage.evaluate(() => document.fonts.ready);
  await artPage.waitForTimeout(120);
  await artPage.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width, height } });
  return file;
}

const esc = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const backdrop = (w, h) =>
  `<div style="position:absolute;inset:0;background:radial-gradient(1200px 700px at 85% 0%,#1d4573 0%,rgba(29,69,115,0) 60%),radial-gradient(900px 600px at 0% 100%,#173a63 0%,rgba(23,58,99,0) 60%),linear-gradient(160deg,#0F2A4A 0%,#0a1c33 100%)"></div>
   <div style="position:absolute;inset:0;opacity:.07;background-image:linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px);background-size:${Math.round(w / 32)}px ${Math.round(w / 32)}px"></div>`;

/** Кадр-рамка: фон и «окна» с прозрачными отверстиями под видео. */
function frameHtml(w, h, slots, extra = "") {
  const holes = slots
    .map((s) => `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h - s.r}" fill="#000"/><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="#000"/>`)
    .join("");
  const mask = `<svg width="0" height="0" style="position:absolute"><defs><mask id="holes" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/>${holes}</mask></defs></svg>`;
  const windows = slots
    .map((s) => {
      const bar = s.bar ?? 0;
      const top = s.phone ? s.y - 14 : s.y - bar;
      const box = s.phone
        ? `left:${s.x - 14}px;top:${top}px;width:${s.w + 28}px;height:${s.h + 28}px;border-radius:${s.r + 14}px;background:#0b1220;box-shadow:0 40px 90px rgba(0,0,0,.5),0 0 0 2px rgba(255,255,255,.14)`
        : `left:${s.x}px;top:${top}px;width:${s.w}px;height:${s.h + bar}px;border-radius:${s.r}px;background:#e9edf3;box-shadow:0 34px 80px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.1)`;
      const chrome = bar
        ? `<div style="position:absolute;left:${s.x}px;top:${top}px;width:${s.w}px;height:${bar}px;display:flex;align-items:center;gap:8px;padding:0 16px;box-sizing:border-box">
             <i style="width:12px;height:12px;border-radius:50%;background:#f87171"></i><i style="width:12px;height:12px;border-radius:50%;background:#fbbf24"></i><i style="width:12px;height:12px;border-radius:50%;background:#34d399"></i>
             <span style="margin-left:14px;font:600 ${Math.round(bar * 0.34)}px var(--font-inter);color:#475569">${esc(s.label ?? "")}</span></div>`
        : "";
      return `<div style="position:absolute;${box}"></div>${chrome}`;
    })
    .join("");
  return `${mask}<div style="position:absolute;inset:0;mask:url(#holes);-webkit-mask:url(#holes)">${backdrop(w, h)}${windows}${extra}</div>`;
}

function captionHtml(w, h, text, style) {
  const { bottom, size, maxWidth, title } = style;
  if (title) {
    return `<div style="position:absolute;left:${style.left}px;bottom:${bottom}px;display:flex;align-items:stretch;border-radius:18px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.45)">
      <div style="width:10px;background:${ORANGE}"></div>
      <div style="background:rgba(10,24,44,.96);padding:${Math.round(size * 0.5)}px ${Math.round(size * 0.85)}px;font:800 ${size}px var(--font-manrope);letter-spacing:-.01em;color:#fff;white-space:nowrap">${esc(text)}</div></div>`;
  }
  return `<div style="position:absolute;left:0;right:0;bottom:${bottom}px;display:flex;justify-content:center">
    <div style="max-width:${maxWidth}px;background:rgba(8,20,38,.94);border:1px solid rgba(255,255,255,.16);border-radius:${Math.round(size * 0.8)}px;padding:${Math.round(size * 0.45)}px ${Math.round(size * 0.95)}px;font:600 ${size}px/1.3 var(--font-inter);color:#fff;text-align:center;box-shadow:0 12px 36px rgba(0,0,0,.4)">
    <span style="display:inline-block;width:${Math.round(size * 0.36)}px;height:${Math.round(size * 0.36)}px;border-radius:50%;background:${ORANGE};margin-right:${Math.round(size * 0.45)}px;vertical-align:middle;position:relative;top:-2px"></span>${esc(text)}</div></div>`;
}

function cardHtml(w, h, { kicker, title, lines, big }) {
  const unit = w > h ? w / 1700 : w / 800;
  return `${backdrop(w, h)}
  <div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 ${Math.round(w * 0.09)}px;color:#fff">
    <div style="display:flex;align-items:center;gap:${18 * unit}px;margin-bottom:${40 * unit}px">
      <div style="width:${64 * unit}px;height:${64 * unit}px;border-radius:${16 * unit}px;background:#fff;display:flex;align-items:center;justify-content:center">
        <svg width="${40 * unit}" height="${40 * unit}" viewBox="0 0 24 24"><path d="M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z" fill="${ORANGE}"/></svg></div>
      <div style="font:800 ${38 * unit}px var(--font-manrope)">Альтаир <span style="color:${ORANGE}">Снаб</span></div>
    </div>
    ${kicker ? `<div style="font:700 ${24 * unit}px var(--font-inter);letter-spacing:.14em;text-transform:uppercase;color:${ORANGE};margin-bottom:${20 * unit}px">${esc(kicker)}</div>` : ""}
    <div style="font:800 ${(big ?? 84) * unit}px/1.08 var(--font-manrope);letter-spacing:-.02em;max-width:${Math.round(w * 0.8)}px">${title}</div>
    <div style="margin-top:${44 * unit}px;display:flex;flex-direction:column;gap:${16 * unit}px">
      ${lines.map((line) => `<div style="font:500 ${34 * unit}px/1.3 var(--font-inter);color:#cbd5e1">${line}</div>`).join("")}
    </div>
  </div>`;
}

/* ---------- ffmpeg ---------- */

function ffmpeg(args) {
  execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: ["ignore", "inherit", "inherit"] });
}

function frameList(name, frames, duration) {
  const file = path.join(BUILD, `${name}.txt`);
  const lines = [];
  frames.forEach((frame, index) => {
    const start = index === 0 ? 0 : frame.t;
    const end = frames[index + 1]?.t ?? duration;
    lines.push(`file '${frame.file}'`, `duration ${(Math.max(end - start, 1) / 1000).toFixed(4)}`);
  });
  lines.push(`file '${frames.at(-1).file}'`);
  fs.writeFileSync(file, lines.join("\n"));
  return file;
}

/** Фильтр масштаба с плавными наездами (scale по кадрам + crop фиксированного размера). */
function zoomFilter(zooms, w, h, crop) {
  const pre = crop ? `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y},` : "";
  if (!zooms.length) return `${pre}scale=${w}:${h}:flags=lanczos`;
  const smooth = (z) => {
    const t0 = (z.t / 1000).toFixed(3);
    const t1 = ((z.t + z.d) / 1000).toFixed(3);
    const u = `(clip((t-${t0})/${RAMP},0,1)*clip((${t1}-t)/${RAMP},0,1))`;
    return `(${u}*${u}*(3-2*${u}))`;
  };
  const Z = `(1+${zooms.map((z) => `${(z.scale - 1).toFixed(3)}*${smooth(z)}`).join("+")})`;
  const pick = (key) => zooms.map((z) => `between(t,${(z.t / 1000 - 0.05).toFixed(3)},${((z.t + z.d) / 1000 + 0.05).toFixed(3)})*${z[key].toFixed(4)}`).join("+");
  const x = `clip(${w}*${Z}*(${pick("cx")})-${w}/2,0,${w}*${Z}-${w})`;
  const y = `clip(${h}*${Z}*(${pick("cy")})-${h}/2,0,${h}*${Z}-${h})`;
  return `${pre}scale=w='2*trunc(${w}*${Z}/2)':h='2*trunc(${h}*${Z}/2)':eval=frame:flags=lanczos,crop=${w}:${h}:x='${x}':y='${y}'`;
}

/**
 * Собирает клип сцены.
 * layout: { canvas:[w,h], frame: png, slots:[{track,x,y,w,h,crop?}], caption:{...}, titleStyle:{...} }
 */
async function renderScene(scene, layout, out, { title = scene.title, zooms = true } = {}) {
  const [cw, ch] = layout.canvas;
  const duration = scene.duration / 1000;
  if (process.env.REUSE_CLIPS && fs.existsSync(out)) return { file: out, duration };
  const inputs = [];
  const chains = [`color=c=${NAVY.replace("#", "0x")}:s=${cw}x${ch}:r=${FPS}:d=${duration.toFixed(3)}[bg]`];
  let last = "bg";
  layout.slots.forEach((slot, index) => {
    const frames = scene.frames[slot.track];
    inputs.push("-f", "concat", "-safe", "0", "-i", frameList(`${scene.id}-${slot.track}`, frames, scene.duration));
    const own = zooms ? scene.zooms.filter((z) => z.track === slot.track) : [];
    chains.push(`[${index}:v]fps=${FPS},${zoomFilter(own, slot.w, slot.h, slot.crop)},setsar=1[s${index}]`);
    chains.push(`[${last}][s${index}]overlay=${slot.x}:${slot.y}:eof_action=repeat[b${index}]`);
    last = `b${index}`;
  });
  let n = layout.slots.length;
  const addImage = (file) => {
    inputs.push("-loop", "1", "-framerate", String(FPS), "-t", duration.toFixed(3), "-i", file);
    return n++;
  };
  const frameIndex = addImage(layout.frame);
  chains.push(`[${last}][${frameIndex}:v]overlay=0:0[f]`);
  last = "f";

  const overlays = [];
  if (title) overlays.push({ text: title, t: 250, d: 2300, style: { ...layout.titleStyle, title: true } });
  for (const caption of scene.captions) {
    const start = Math.max(caption.t, title ? 2700 : 150);
    const next = scene.captions.find((other) => other.t > caption.t);
    const end = Math.min(start + caption.d, scene.duration - 100, next ? Math.max(next.t, 2700) - 120 : Infinity);
    if (end - start > 700) overlays.push({ text: caption.text, t: start, d: end - start, style: layout.caption });
  }
  for (const [index, overlay] of overlays.entries()) {
    const file = await png(`${path.basename(out, ".mp4")}-cap${index}`, cw, ch, captionHtml(cw, ch, overlay.text, overlay.style));
    const input = addImage(file);
    const s = overlay.t / 1000;
    const e = (overlay.t + overlay.d) / 1000;
    chains.push(`[${input}:v]format=rgba,fade=t=in:st=${s.toFixed(3)}:d=0.28:alpha=1,fade=t=out:st=${(e - 0.28).toFixed(3)}:d=0.28:alpha=1[c${index}]`);
    chains.push(`[${last}][c${index}]overlay=0:0:enable='between(t,${s.toFixed(3)},${e.toFixed(3)})'[o${index}]`);
    last = `o${index}`;
  }
  ffmpeg([...inputs, "-filter_complex", chains.join(";"), "-map", `[${last}]`, "-t", duration.toFixed(3), "-r", String(FPS),
    "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", out]);
  return { file: out, duration };
}

function renderCard(image, seconds, out, [w, h]) {
  const frames = Math.round(seconds * FPS);
  ffmpeg(["-loop", "1", "-framerate", String(FPS), "-t", String(seconds), "-i", image, "-filter_complex",
    `[0:v]scale=${w * 2}:${h * 2}:flags=lanczos,zoompan=z='1+0.035*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${w}x${h}:fps=${FPS},format=yuv420p[v]`,
    "-map", "[v]", "-t", String(seconds), "-c:v", "libx264", "-preset", "medium", "-crf", "14", out]);
  return { file: out, duration: seconds };
}

function joinClips(clips, out) {
  const inputs = clips.flatMap((clip) => ["-i", clip.file]);
  const chains = [];
  let last = "0:v";
  let offset = 0;
  const marks = [];
  clips.forEach((clip, index) => {
    marks.push({ ...clip, at: Math.max(0, offset) });
    if (index === clips.length - 1) return;
    offset += clip.duration - XFADE;
    chains.push(`[${last}][${index + 1}:v]xfade=transition=fade:duration=${XFADE}:offset=${offset.toFixed(3)}[x${index}]`);
    last = `x${index}`;
  });
  const total = clips.reduce((sum, clip) => sum + clip.duration, 0) - XFADE * (clips.length - 1);
  chains.push(`[${last}]fade=t=in:st=0:d=0.4,fade=t=out:st=${(total - 0.5).toFixed(3)}:d=0.5,scale=in_range=auto:out_range=tv,format=yuv420p[v]`);
  ffmpeg([...inputs, "-filter_complex", chains.join(";"), "-map", "[v]", "-r", String(FPS), "-c:v", "libx264", "-preset", "slow",
    "-crf", "18", "-pix_fmt", "yuv420p", "-color_range", "tv", "-movflags", "+faststart", "-an", out]);
  return { total, marks };
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/* ---------- Раскладки ---------- */

const scenes = readScenes();
const byId = Object.fromEntries(scenes.map((scene) => [scene.id, scene]));
const WINDOW_LABELS = { site: "Альтаир Снаб — сайт и кабинет партнёра", admin: "Альтаир Снаб — админ-панель", onec: "1С:Предприятие — Управление торговлей (эмулятор)" };
const report = [];

async function buildMain() {
  const canvas = [1920, 1080];
  const caption = { bottom: 20, size: 30, maxWidth: 1500 };
  const titleStyle = { left: 284, bottom: 136, size: 50 };
  const frames = {};
  for (const track of ["site", "admin", "onec"]) {
    frames[track] = await png(`frame-window-${track}`, 1920, 1080,
      frameHtml(1920, 1080, [{ x: 240, y: 76, w: 1440, h: 900, r: 14, bar: 44, label: WINDOW_LABELS[track] }]));
  }
  const split = await png("frame-split", 1920, 1080, frameHtml(1920, 1080, [
    { x: 40, y: 250, w: 904, h: 565, r: 12, bar: 40, label: "1С — менеджер" },
    { x: 976, y: 250, w: 904, h: 565, r: 12, bar: 40, label: "Сайт — кабинет партнёра" },
  ]));
  const phoneText = `<div style="position:absolute;left:190px;top:330px;width:820px;color:#fff">
      <div style="font:700 26px var(--font-inter);letter-spacing:.14em;text-transform:uppercase;color:${ORANGE}">Адаптив</div>
      <div style="margin-top:22px;font:800 76px/1.08 var(--font-manrope);letter-spacing:-.02em">Кабинет партнёра работает и&nbsp;с&nbsp;телефона</div>
      <div style="margin-top:34px;font:500 34px/1.35 var(--font-inter);color:#cbd5e1">Каталог с ценами, корзина и статусы заказов — на экране 390 px без горизонтальной прокрутки</div></div>`;
  const phone = await png("frame-phone", 1920, 1080, frameHtml(1920, 1080, [{ x: 1190, y: 80, w: 425, h: 920, r: 34, phone: true }], phoneText));

  const clips = [];
  const intro = await png("card-intro", 1920, 1080, cardHtml(1920, 1080, {
    kicker: "Демонстрационный проект",
    title: `B2B-портал для партнёров<br/>с&nbsp;обменом <span style="color:${ORANGE}">1С</span>`,
    lines: ["Корпоративный сайт · кабинет партнёра · админ-панель · обмен с 1С", "Next.js · Supabase · OData 1С"],
  }));
  clips.push({ ...renderCard(intro, 3.6, path.join(BUILD, "main-00-intro.mp4"), canvas), title: "Интро" });

  let chapter = "";
  for (const scene of scenes.filter((item) => /^\d/.test(item.id))) {
    const out = path.join(BUILD, `main-${scene.id}.mp4`);
    let layout;
    if (scene.layout === "split") {
      layout = { canvas, frame: split, caption, titleStyle: { left: 60, bottom: 136, size: 50 },
        slots: [{ track: "onec", x: 40, y: 250, w: 904, h: 565 }, { track: "site", x: 976, y: 250, w: 904, h: 565 }] };
    } else if (scene.layout === "phone") {
      layout = { canvas, frame: phone, caption, titleStyle: null, slots: [{ track: "phone", x: 1190, y: 80, w: 425, h: 920 }] };
    } else {
      const track = Object.keys(scene.frames)[0];
      layout = { canvas, frame: frames[track], caption, titleStyle, slots: [{ track, x: 240, y: 76, w: 1440, h: 900 }] };
    }
    const clip = await renderScene(scene, layout, out, { title: scene.layout === "phone" ? null : scene.title });
    chapter = scene.title ?? chapter;
    clips.push({ ...clip, title: scene.title, chapter });
    console.log(`  клип ${scene.id}: ${clip.duration.toFixed(1)} с`);
  }

  const outro = await png("card-outro", 1920, 1080, cardHtml(1920, 1080, {
    kicker: "Попробуйте сами",
    title: `Демо: <span style="color:${ORANGE}">altair-snab.vercel.app</span>`,
    big: 76,
    lines: ["Вход — кнопки «Демо-доступ» на странице входа: партнёр, администратор, менеджер 1С", "Подключение реальной 1С — смена адреса и учётных данных"],
  }));
  clips.push({ ...renderCard(outro, 4.6, path.join(BUILD, "main-99-outro.mp4"), canvas), title: "Аутро" });

  const target = path.join(VIDEO_DIR, "altair-demo-1080p.mp4");
  const { total, marks } = joinClips(clips, target);
  report.push(`\n## altair-demo-1080p.mp4 — ${clock(total)} (${(fs.statSync(target).size / 1048576).toFixed(1)} МБ)\n`, "| Таймкод | Сцена |", "|---|---|");
  for (const mark of marks.filter((item) => item.title)) report.push(`| ${clock(mark.at)} | ${mark.title} |`);
  fs.writeFileSync(path.join(BUILD, "main-marks.json"), JSON.stringify(marks));
  console.log(`✓ ${target} — ${clock(total)}`);
}

function slice(scene, from, to = scene.duration) {
  const cut = (list) => list.filter((item) => item.t >= from - 1 && item.t < to).map((item) => ({ ...item, t: Math.max(0, item.t - from) }));
  const frames = Object.fromEntries(
    Object.entries(scene.frames).map(([name, list]) => {
      const before = list.filter((frame) => frame.t < from).at(-1);
      const inside = list.filter((frame) => frame.t >= from && frame.t < to).map((frame) => ({ ...frame, t: frame.t - from }));
      return [name, before ? [{ ...before, t: 0 }, ...inside] : inside];
    }),
  );
  return { ...scene, duration: to - from, frames, captions: cut(scene.captions), zooms: [] };
}

async function buildVertical() {
  const canvas = [1080, 1920];
  const caption = { bottom: 120, size: 44, maxWidth: 960 };
  const titleStyle = { left: 60, bottom: 1700, size: 60 };
  const phoneSlot = { x: 165, y: 250, w: 750, h: 1623 };
  const phone = await png("frame-vphone", 1080, 1920, frameHtml(1080, 1920, [{ ...phoneSlot, r: 56, phone: true }]));
  const wide = (label, h) => png(`frame-vwide-${label.length}`, 1080, 1920,
    frameHtml(1080, 1920, [{ x: 30, y: 560, w: 1020, h, r: 22, bar: 60, label }]));
  const phoneLayout = { canvas, frame: phone, caption: { ...caption, bottom: 60 }, titleStyle: { left: 60, bottom: 1730, size: 58 }, slots: [{ track: "phone", ...phoneSlot }] };
  const cropLayout = async (track, label, crop) => {
    const h = Math.round((1020 * crop.h) / crop.w);
    return { canvas, frame: await wide(label, h), caption: { ...caption, bottom: 1920 - 560 - h - 190 }, titleStyle: { left: 30, bottom: 1470, size: 58 },
      slots: [{ track, x: 30, y: 560, w: 1020, h, crop }] };
  };

  const clips = [];
  const intro = await png("card-vintro", 1080, 1920, cardHtml(1080, 1920, {
    kicker: "Демо-проект",
    title: `B2B-портал с&nbsp;обменом <span style="color:${ORANGE}">1С</span>`,
    big: 104,
    lines: ["Заказ из кабинета — сразу документ в&nbsp;1С, статус обратно — за секунды"],
  }));
  clips.push(renderCard(intro, 3, path.join(BUILD, "v-00.mp4"), canvas));
  clips.push(await renderScene(byId["v1-phone-order"], phoneLayout, path.join(BUILD, "v-01.mp4")));
  clips.push(await renderScene(byId["v2-onec-ship"], await cropLayout("onec", "1С — заказ клиента", { w: 1800, h: 1100, x: 0, y: 0 }), path.join(BUILD, "v-02.mp4"), { zooms: false }));
  clips.push(await renderScene(byId["v3-phone-status"], phoneLayout, path.join(BUILD, "v-03.mp4")));
  const journal = byId["09-journal"];
  const opened = journal.captions.at(-1)?.t ?? journal.duration / 2;
  clips.push(await renderScene({ ...slice(journal, opened - 300), title: "Журнал обмена" },
    await cropLayout("admin", "Журнал обмена — запрос 1С", { w: 1320, h: 1420, x: 1560, y: 0 }), path.join(BUILD, "v-04.mp4"), { zooms: false }));
  const outro = await png("card-voutro", 1080, 1920, cardHtml(1080, 1920, {
    kicker: "Попробуйте сами",
    title: `altair-snab<wbr/>.vercel.app`,
    big: 96,
    lines: ["Вход в один клик: партнёр, администратор, менеджер 1С"],
  }));
  clips.push(renderCard(outro, 3.5, path.join(BUILD, "v-99.mp4"), canvas));

  const target = path.join(VIDEO_DIR, "altair-demo-vertical.mp4");
  const { total } = joinClips(clips, target);
  report.push(`\n## altair-demo-vertical.mp4 — ${clock(total)} (${(fs.statSync(target).size / 1048576).toFixed(1)} МБ)\n`,
    "Интро → заказ с телефона → менеджер в 1С → статус в кабинете → журнал обмена → аутро.");
  console.log(`✓ ${target} — ${clock(total)}`);
}

if (MODE === "main" || MODE === "all") await buildMain();
if (MODE === "vertical" || MODE === "all") await buildVertical();
await browser.close();
fs.writeFileSync(path.join(BUILD, "report.md"), report.join("\n"));
console.log(report.join("\n"));
