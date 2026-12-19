/* Контрольные кадры: по два из каждой сцены в docs/video/frames и контактные листы. Запуск: node scripts/video/frames.mjs */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { RAW_DIR, VIDEO_DIR } from "./lib.mjs";

const OUT = path.join(VIDEO_DIR, "frames");
const marks = JSON.parse(fs.readFileSync(path.join(RAW_DIR, "_build", "main-marks.json"), "utf8"));
const video = path.join(VIDEO_DIR, "altair-demo-1080p.mp4");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const run = (args) => execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args]);
let index = 0;
for (const mark of marks) {
  const points = mark.duration > 8 ? [0.12, 0.45, 0.8, 0.95] : [0.3, 0.85];
  for (const share of points) {
    index += 1;
    const at = mark.at + mark.duration * share;
    run(["-ss", at.toFixed(2), "-i", video, "-frames:v", "1", "-vf", "scale=960:-1", path.join(OUT, `${String(index).padStart(2, "0")}.jpg`)]);
  }
}
for (let sheet = 0; sheet * 9 < index; sheet += 1) {
  run(["-start_number", String(sheet * 9 + 1), "-i", path.join(OUT, "%02d.jpg"), "-frames:v", "1", "-vf", "tile=3x3", path.join(OUT, `sheet-${sheet + 1}.jpg`)]);
}
console.log(`Кадров: ${index}, листы в ${OUT}`);
