import { NextResponse, type NextRequest } from "next/server"

import { aggregateSynergy } from "@/lib/builder/party"
import { CATALYST_MAX_PER_SLOT, CATALYST_MAX_TOTAL_COST } from "@/lib/constants/game"
import { getGear, getParties } from "@/lib/data/queries"
import { renderPartyCard } from "@/lib/og/render"
import { evaluateCatalystPlan } from "@/lib/validators/catalyst"

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,119}$/

/**
 * 촉매 빌더 요약 카드 PNG (무상태). 쿼리: t=제목, c=캐릭터 slug 4개(,), k=슬롯별 촉매 slug(,)를 슬롯 간 '.'로 구분.
 * 서버에서 DB 기준으로 다시 검증·집계하며 규칙(4인 · 슬롯당 3개 · 14코스트)을 어기면 400.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams
  const title = (sp.get("t") ?? "내 파티").slice(0, 40) || "내 파티"
  const cSlugs = (sp.get("c") ?? "").split(",")
  const kSlots = (sp.get("k") ?? "").split(".")
  if (cSlugs.length !== 4 || kSlots.length > 4) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 })
  if (cSlugs.some((s) => !SLUG_RE.test(s)) || new Set(cSlugs).size !== 4) return NextResponse.json({ error: "캐릭터 4명이 필요합니다." }, { status: 400 })

  const kLists = [0, 1, 2, 3].map((i) => (kSlots[i] ?? "").split(",").filter(Boolean))
  if (kLists.some((l) => l.length > CATALYST_MAX_PER_SLOT || l.some((s) => !SLUG_RE.test(s)))) {
    return NextResponse.json({ error: "촉매 입력이 올바르지 않습니다." }, { status: 400 })
  }

  const [{ characters }, { catalysts }] = await Promise.all([getParties(), getGear()])
  const chars = cSlugs.map((s) => characters.find((c) => c.slug === s))
  if (chars.some((c) => !c)) return NextResponse.json({ error: "알 수 없는 캐릭터입니다." }, { status: 400 })
  const cats = kLists.map((l) => l.map((s) => catalysts.find((c) => c.slug === s)))
  if (cats.some((l) => l.some((c) => !c))) return NextResponse.json({ error: "알 수 없는 촉매입니다." }, { status: 400 })

  const ev = evaluateCatalystPlan(
    { slots: cats.map((l, i) => ({ slot: i + 1, catalyst_ids: l.map((c) => c!.id) })) },
    new Map(catalysts.map((c) => [c.id, c.cost])),
  )
  if (!ev.ok) return NextResponse.json({ error: ev.errors[0] }, { status: 400 })

  const png = await renderPartyCard({
    title,
    members: chars.map((c, i) => ({ name: c!.name_ko, element: c!.element, catalysts: cats[i].map((x) => x!.name_ko), cost: ev.slotCosts[i + 1] ?? 0 })),
    totalCost: ev.totalCost,
    maxCost: CATALYST_MAX_TOTAL_COST,
    synergy: aggregateSynergy(cats.map((l) => ({ catalystIds: l.map((c) => c!.id) })), new Map(catalysts.map((c) => [c.id, c.synergy_tags]))),
    ok: true,
  })
  png.headers.set("Cache-Control", "public, max-age=300, s-maxage=3600")
  png.headers.set("Content-Disposition", 'inline; filename="party.png"')
  return png
}
