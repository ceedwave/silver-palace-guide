import assert from "node:assert/strict"
import { test } from "node:test"

import { COMBAT_GUIDES, GACHA_CAUTION, GACHA_RULES, PLATFORM_FAQ, ROTATION_RULES } from "../src/lib/content/beginner-guide"
import {
  BRAINSTORM_PHASES,
  HOTFIX_NOTES,
  LIVE_EVENTS,
  OFFICIAL_LINKS,
  VERSION_ROADMAP,
  currentRoadmapPhaseId,
  daysUntil,
  eventPhase,
  formatEventPeriod,
  formatKstDate,
  type SourceKind,
} from "../src/lib/content/updates"

// src/lib/content/ 정적 콘텐츠 모듈 무결성 (ADR-005) — URL 형식 · ISO 날짜 · ID 유일성 · 출처 배지

const COLLECTIONS: Record<string, { id: string }[]> = {
  LIVE_EVENTS,
  VERSION_ROADMAP,
  BRAINSTORM_PHASES,
  HOTFIX_NOTES,
  OFFICIAL_LINKS,
  COMBAT_GUIDES,
  ROTATION_RULES,
  GACHA_RULES,
  PLATFORM_FAQ,
}

const SOURCES: SourceKind[] = ["공식 공지", "인게임 공지", "체험 보도", "커뮤니티 정리"]
/** 시각 포함 ISO 8601 + 명시적 오프셋 (서버 시간 해석이 런타임 TZ에 흔들리지 않도록) */
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function assertUrl(url: string, where: string) {
  assert.match(url, /^https?:\/\//, `${where}: URL 형식 오류 (${url})`)
  assert.doesNotThrow(() => new URL(url), `${where}: URL 파싱 실패 (${url})`)
  // 리서치 원문의 마크다운 이스케이프 잔재 금지
  assert.ok(!/\\/.test(url), `${where}: 이스케이프 문자 포함 (${url})`)
}

function assertDateTime(iso: string, where: string) {
  assert.match(iso, ISO_DATETIME, `${where}: ISO 시각 형식 오류 (${iso})`)
  assert.ok(Number.isFinite(Date.parse(iso)), `${where}: 시각 파싱 실패 (${iso})`)
}

test("콘텐츠: 모든 컬렉션이 비어 있지 않고 ID가 유일", () => {
  for (const [name, rows] of Object.entries(COLLECTIONS)) {
    assert.ok(rows.length > 0, `${name}이(가) 비어 있습니다.`)
    const seen = new Set<string>()
    for (const r of rows) {
      assert.ok(r.id && !seen.has(r.id), `${name}: id 누락 또는 중복 (${r.id})`)
      seen.add(r.id)
    }
  }
})

test("콘텐츠: 모든 URL이 http(s) 형식이며 출처 배지가 유효", () => {
  for (const [name, rows] of Object.entries(COLLECTIONS)) {
    for (const r of rows as ({ id: string; url: string; source?: SourceKind })[]) {
      assertUrl(r.url, `${name}.${r.id}`)
      if (name !== "OFFICIAL_LINKS") assert.ok(r.source && SOURCES.includes(r.source), `${name}.${r.id}: 출처 배지 누락/오류 (${r.source})`)
    }
  }
  for (const l of OFFICIAL_LINKS) assert.match(l.url, /^https:\/\//, `OFFICIAL_LINKS.${l.id}: https가 아닙니다.`)
})

test("콘텐츠: 이벤트·로드맵 ISO 시각 파싱 및 startsAt < endsAt", () => {
  for (const e of [...LIVE_EVENTS, ...VERSION_ROADMAP]) {
    assertDateTime(e.startsAt, e.id)
    if (e.endsAt !== null) {
      assertDateTime(e.endsAt, e.id)
      assert.ok(Date.parse(e.startsAt) < Date.parse(e.endsAt), `${e.id}: startsAt이 endsAt보다 늦습니다.`)
    }
  }
  for (const e of LIVE_EVENTS) if (e.endsAt === null) assert.ok(e.endsLabel, `${e.id}: 종료 미정 이벤트는 endsLabel이 필요합니다.`)
})

test("콘텐츠: 버전 로드맵은 시간순이며 단계 사이에 겹침이 없음", () => {
  for (let i = 1; i < VERSION_ROADMAP.length; i++) {
    const prev = VERSION_ROADMAP[i - 1]!
    const cur = VERSION_ROADMAP[i]!
    assert.ok(prev.endsAt !== null, `${prev.id}: 마지막 단계가 아닌데 endsAt이 없습니다.`)
    assert.ok(Date.parse(prev.endsAt) <= Date.parse(cur.startsAt), `${prev.id} → ${cur.id}: 기간이 겹칩니다.`)
  }
  for (const p of VERSION_ROADMAP) assert.ok(p.banners.length > 0, `${p.id}: 픽업 배너가 없습니다.`)
})

test("콘텐츠: 브레인스토밍·핫픽스 날짜 형식과 순서", () => {
  for (const list of [BRAINSTORM_PHASES.map((b) => ({ id: b.id, d: b.opensOn })), HOTFIX_NOTES.map((h) => ({ id: h.id, d: h.date }))]) {
    list.forEach(({ id, d }, i) => {
      assert.match(d, ISO_DATE, `${id}: 날짜 형식 오류 (${d})`)
      assert.ok(Number.isFinite(Date.parse(d)), `${id}: 날짜 파싱 실패`)
      if (i > 0) assert.ok(list[i - 1]!.d < d, `${id}: 날짜가 오름차순이 아닙니다.`)
    })
  }
  assert.equal(BRAINSTORM_PHASES.length, 4)
  for (const h of HOTFIX_NOTES) {
    assert.equal(h.source, "인게임 공지", `${h.id}: 핫픽스는 인게임 공지 출처여야 합니다.`)
    assert.ok(h.items.length > 0, `${h.id}: 수정 항목이 비어 있습니다.`)
  }
})

test("콘텐츠: 가챠 미확인 수치는 규칙에 싣지 않고 주의 문구만 둔다 (ADR-003)", () => {
  assert.ok(GACHA_CAUTION.length > 0)
  for (const r of GACHA_RULES) assert.ok(!/100회/.test(r.detail), `${r.id}: 미확인 100회 확정 수치가 포함되어 있습니다.`)
  assert.ok(!/\d/.test(GACHA_CAUTION), "주의 문구에 미확인 수치가 포함되어 있습니다.")
})

test("헬퍼: eventPhase · daysUntil · currentRoadmapPhaseId · 포맷", () => {
  const ev = { startsAt: "2026-12-14T12:00:00+09:00", endsAt: "2027-01-25T06:59:59+09:00" }
  assert.equal(eventPhase(ev, Date.parse("2026-12-14T11:59:59+09:00")), "upcoming")
  assert.equal(eventPhase(ev, Date.parse("2026-12-16T00:00:00+09:00")), "live")
  assert.equal(eventPhase(ev, Date.parse("2027-01-25T06:59:59+09:00")), "ended")
  assert.equal(eventPhase({ startsAt: ev.startsAt, endsAt: null }, Date.parse("2030-01-01T00:00:00Z")), "live")

  assert.equal(daysUntil("2026-12-21T23:59:59+09:00", Date.parse("2026-12-16T12:00:00+09:00")), 6)
  assert.equal(daysUntil("2026-12-16T13:00:00+09:00", Date.parse("2026-12-16T12:00:00+09:00")), 1)
  assert.equal(daysUntil("2026-12-01T00:00:00+09:00", Date.parse("2026-12-16T12:00:00+09:00")), 0)

  assert.equal(currentRoadmapPhaseId(Date.parse("2026-12-16T12:00:00+09:00")), "v1-0-first-half")
  assert.equal(currentRoadmapPhaseId(Date.parse("2027-01-10T12:00:00+09:00")), "v1-0-second-half")
  assert.equal(currentRoadmapPhaseId(Date.parse("2027-03-01T12:00:00+09:00")), "v1-1")
  assert.equal(currentRoadmapPhaseId(Date.parse("2026-12-01T00:00:00+09:00")), null)

  // KST 고정 포맷 (UTC 자정 직전 = KST 다음 날)
  assert.equal(formatKstDate("2026-12-14T15:30:00Z"), "2026.12.15")
  assert.equal(formatKstDate("2027-01-11"), "2027.01.11")
  assert.equal(formatEventPeriod({ startsAt: "2026-12-15T10:00:00+09:00", endsAt: null, endsLabel: "점검 전" }), "2026.12.15 10:00 ~ 점검 전")
})

test("콘텐츠: 로테이션 공통 규칙은 커뮤니티 정리 출처로 표기 (ADR-006)", () => {
  for (const r of ROTATION_RULES) assert.equal(r.source, "커뮤니티 정리", `${r.id}: 출처 배지가 커뮤니티 정리가 아닙니다.`)
})
