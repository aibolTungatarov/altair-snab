import { ImageResponse } from "next/og";

/*
 * Обложка для соцсетей и мессенджеров. Внешние шрифты не подключаем, а встроенный шрифт next/og
 * не содержит кириллицы — поэтому на изображении только знак, латинская надпись и графика.
 */

export const alt = "Альтаир Снаб — оптовые поставки инструмента и крепежа";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY_950 = "#0a1c33";
const NAVY_900 = "#0f2a4a";
const BRAND = "#f97316";

function Tile({ x, y, w, h, accent = false }: { x: number; y: number; w: number; h: number; accent?: boolean }) {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 18,
        border: `2px solid ${accent ? BRAND : "rgba(255,255,255,0.14)"}`,
        background: accent ? "rgba(249,115,22,0.16)" : "rgba(255,255,255,0.05)",
        display: "flex",
      }}
    />
  );
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: `linear-gradient(135deg, ${NAVY_900} 0%, ${NAVY_950} 100%)`,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -140,
            bottom: -180,
            width: 560,
            height: 560,
            borderRadius: 9999,
            background: "radial-gradient(closest-side, rgba(249,115,22,0.45), rgba(249,115,22,0))",
            display: "flex",
          }}
        />

        <Tile x={700} y={110} w={180} h={180} />
        <Tile x={900} y={110} w={180} h={180} accent />
        <Tile x={700} y={310} w={180} h={180} accent />
        <Tile x={900} y={310} w={180} h={180} />

        <div style={{ position: "absolute", left: 80, top: 90, display: "flex", flexDirection: "column" }}>
          <svg width="120" height="120" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="8" fill="#ffffff" fillOpacity="0.12" />
            <path d="M16 5.5l2.7 7.8 7.8 2.7-7.8 2.7L16 26.5l-2.7-7.8-7.8-2.7 7.8-2.7z" fill={BRAND} />
          </svg>
          <div style={{ display: "flex", marginTop: 56, fontSize: 92, fontWeight: 700, color: "#ffffff", letterSpacing: -2 }}>
            ALTAIR
            <span style={{ color: BRAND, marginLeft: 24 }}>SNAB</span>
          </div>
          <div style={{ display: "flex", marginTop: 20, width: 120, height: 6, borderRadius: 3, background: BRAND }} />
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: "rgba(255,255,255,0.7)", letterSpacing: 6 }}>
            B2B  ·  1C  ·  2012
          </div>
        </div>
      </div>
    ),
    size,
  );
}
