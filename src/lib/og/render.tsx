import "server-only"

import { readFile } from "node:fs/promises"
import path from "node:path"

import { ImageResponse } from "next/og"

import type { ReactorElement } from "@/types/database"

export const OG_SIZE = { width: 1200, height: 630 }

// Satori는 woff2를 지원하지 않으므로 TrueType(.ttf) 정적 폰트를 읽는다.
const FONT_DIR = path.join(process.cwd(), "node_modules/pretendard/dist/public/static/alternative")
const loadFont = (file: string) => readFile(path.join(FONT_DIR, file))

/** OG 이미지용 속성 파스텔 팔레트 (globals.css 라이트 토큰과 동일 계열) */
const TONE: Record<ReactorElement | "default", { from: string; to: string; fg: string }> = {
  ignis: { from: "#ffe4e6", to: "#e0e7ff", fg: "#9f1239" },
  glacies: { from: "#e0f2fe", to: "#e0e7ff", fg: "#075985" },
  fulmen: { from: "#fef9c3", to: "#ede9fe", fg: "#854d0e" },
  gravitas: { from: "#ede9fe", to: "#e0e7ff", fg: "#5b21b6" },
  radiatio: { from: "#dcfce7", to: "#e0e7ff", fg: "#166534" },
  alba: { from: "#f1f5f9", to: "#ede9fe", fg: "#334155" },
  ferrugo: { from: "#ffedd5", to: "#ede9fe", fg: "#9a3412" },
  default: { from: "#eef2ff", to: "#f5f3ff", fg: "#4338ca" },
}

export async function renderOgCard(opts: {
  title: string
  subtitle?: string | null
  chips?: string[]
  /** 좌측 큰 심볼(이니셜) */
  initial?: string
  element?: ReactorElement | null
}) {
  const [regular, bold] = await Promise.all([loadFont("Pretendard-Medium.ttf"), loadFont("Pretendard-Bold.ttf")])
  const tone = TONE[opts.element ?? "default"]
  const initial = opts.initial ?? Array.from(opts.title)[0] ?? "S"
  const titleSize = opts.title.length > 22 ? 56 : opts.title.length > 14 ? 68 : 84

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
          padding: 64, backgroundImage: `linear-gradient(135deg, ${tone.from} 0%, ${tone.to} 100%)`, color: "#0f172a", fontFamily: "Pretendard",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, borderRadius: 16,
              backgroundImage: "linear-gradient(135deg, #8b5cf6, #6366f1)", color: "#fff", fontSize: 26, fontWeight: 700,
            }}
          >
            SP
          </div>
          <div style={{ fontSize: 30, fontWeight: 700, color: "#4338ca" }}>실버 팰리스 가이드북</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
          <div
            style={{
              display: "flex", alignItems: "center", justifyContent: "center", width: 240, height: 240, borderRadius: 56,
              backgroundColor: "rgba(255,255,255,0.65)", color: tone.fg, fontSize: 150, fontWeight: 700,
            }}
          >
            {initial}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20, flex: 1 }}>
            <div style={{ fontSize: titleSize, fontWeight: 700, lineHeight: 1.15, letterSpacing: -2 }}>{opts.title}</div>
            {opts.subtitle ? <div style={{ fontSize: 30, color: "#475569", lineHeight: 1.35 }}>{opts.subtitle}</div> : null}
          </div>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          {(opts.chips ?? []).map((c) => (
            <div
              key={c}
              style={{ display: "flex", padding: "10px 22px", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.75)", color: tone.fg, fontSize: 26, fontWeight: 700 }}
            >
              {c}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Pretendard", data: regular, weight: 500, style: "normal" },
        { name: "Pretendard", data: bold, weight: 700, style: "normal" },
      ],
    },
  )
}
