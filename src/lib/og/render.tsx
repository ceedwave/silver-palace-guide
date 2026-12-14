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

export type PartyCardMember = { name: string; element: ReactorElement | null; catalysts: string[]; cost: number }

/** 촉매 빌더 요약 카드(공유용 PNG, 1200×630) */
export async function renderPartyCard(opts: {
  title: string
  members: PartyCardMember[]
  totalCost: number
  maxCost: number
  synergy: { tag: string; count: number; active: boolean }[]
  ok: boolean
}) {
  const [regular, bold] = await Promise.all([loadFont("Pretendard-Medium.ttf"), loadFont("Pretendard-Bold.ttf")])
  const pct = Math.min(100, Math.round((opts.totalCost / opts.maxCost) * 100))
  const barColor = opts.ok ? "#6366f1" : "#e11d48"

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 48, gap: 24,
          backgroundImage: "linear-gradient(135deg, #eef2ff 0%, #f5f3ff 100%)", color: "#0f172a", fontFamily: "Pretendard",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 48, height: 48, borderRadius: 14, backgroundImage: "linear-gradient(135deg, #8b5cf6, #6366f1)", color: "#fff", fontSize: 22, fontWeight: 700 }}>SP</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: "#4338ca" }}>실버 팰리스 · 촉매 빌더</div>
          </div>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700, color: opts.ok ? "#4338ca" : "#be123c" }}>
            {`촉매 ${opts.totalCost}/${opts.maxCost} 코스트`}
          </div>
        </div>

        <div style={{ display: "flex", fontSize: opts.title.length > 20 ? 44 : 56, fontWeight: 700, letterSpacing: -1.5 }}>{opts.title}</div>

        <div style={{ display: "flex", gap: 16, flex: 1 }}>
          {opts.members.map((m, i) => {
            const tone = TONE[m.element ?? "default"]
            return (
              <div
                key={i}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, flex: 1, padding: 18, borderRadius: 28, backgroundColor: "rgba(255,255,255,0.8)" }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 120, height: 120, borderRadius: 32, backgroundImage: `linear-gradient(135deg, ${tone.from}, ${tone.to})`, color: tone.fg, fontSize: 70, fontWeight: 700 }}>
                  {Array.from(m.name)[0] ?? "?"}
                </div>
                <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>{m.name}</div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                  {m.catalysts.length === 0 ? (
                    <div style={{ display: "flex", fontSize: 20, color: "#94a3b8" }}>촉매 없음</div>
                  ) : (
                    m.catalysts.map((c, j) => (
                      <div key={j} style={{ display: "flex", fontSize: 20, color: "#475569" }}>{c}</div>
                    ))
                  )}
                </div>
                <div style={{ display: "flex", marginTop: "auto", fontSize: 22, fontWeight: 700, color: "#6366f1" }}>{`${m.cost}코스트`}</div>
              </div>
            )
          })}
        </div>

        <div style={{ display: "flex", height: 16, borderRadius: 999, backgroundColor: "rgba(99,102,241,0.15)" }}>
          <div style={{ display: "flex", width: `${pct}%`, height: 16, borderRadius: 999, backgroundColor: barColor }} />
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {opts.synergy.filter((s) => s.active).slice(0, 5).map((s) => (
            <div key={s.tag} style={{ display: "flex", padding: "8px 18px", borderRadius: 999, backgroundColor: "#ede9fe", color: "#5b21b6", fontSize: 22, fontWeight: 700 }}>
              {`${s.tag} ×${s.count}`}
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
