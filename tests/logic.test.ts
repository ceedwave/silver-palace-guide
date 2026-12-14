import assert from "node:assert/strict"
import { test } from "node:test"

import { calcShortfall, ascensionStageForLevel } from "../src/lib/calc/materials"
import { aggregateSynergy, makeShareCode, matchParty, SHARE_CODE_RE } from "../src/lib/builder/party"
import {
  activePath, buildGraph, customPuzzleState, edgeStatus, isPuzzleUnlocked, layoutGraph, nodeAccess,
  nodeStatus, resolveOverlaps, sanitizeCustomBoard, selectNode, type CaseNode, type StateMap,
} from "../src/lib/caseboard/logic"
import { mergeItems, pullMerge, type EntryMap } from "../src/lib/sync/merge"
import { dailyBucket, isChecked, nextDailyReset, nextWeeklyReset, weeklyBucket } from "../src/lib/time/reset"
import { evaluateCatalystPlan } from "../src/lib/validators/catalyst"

const kst = (s: string) => new Date(`${s}+09:00`).getTime()

test("병합: 합치기는 항목별 최신 우선 + 합집합", () => {
  const local: EntryMap<number> = { a: { v: 1, t: 10 }, b: { v: 2, t: 50 }, c: { v: 3, t: 5 } }
  const cloud = { a: { v: 9, t: 20 }, b: { v: 8, t: 20 }, d: { v: 4, t: 1 } }
  const r = mergeItems(local, cloud, "merge")
  assert.equal(r.next.a.v, 9)
  assert.equal(r.next.b.v, 2)
  assert.equal(r.next.c.v, 3)
  assert.equal(r.next.d.v, 4)
  assert.deepEqual(r.toUpsert.sort(), ["b", "c"])
  assert.deepEqual(r.toDelete, [])
})
test("병합: 클라우드 유지 / 현재 기기 덮어쓰기", () => {
  const local: EntryMap<number> = { a: { v: 1, t: 10 }, x: { v: 7, t: 1, d: true } }
  const cloud = { a: { v: 9, t: 20 }, d: { v: 4, t: 1 } }
  const c = mergeItems(local, cloud, "cloud")
  assert.deepEqual(Object.keys(c.next).sort(), ["a", "d"])
  assert.equal(c.toUpsert.length, 0)
  const l = mergeItems(local, cloud, "local")
  assert.deepEqual(Object.keys(l.next), ["a"])
  assert.deepEqual(l.toDelete, ["d"])
  assert.deepEqual(l.toUpsert, ["a"])
})
test("병합: 로컬 삭제 표식이 더 최신이면 클라우드 삭제", () => {
  const r = mergeItems({ a: { v: 1, t: 30, d: true } }, { a: { v: 1, t: 20 } }, "merge")
  assert.deepEqual(r.toDelete, ["a"])
  const r2 = mergeItems({ a: { v: 1, t: 10, d: true } }, { a: { v: 1, t: 20 } }, "merge")
  assert.equal(r2.next.a.v, 1)
})
test("재동기화: 다른 기기에서 삭제된 동기화 항목은 로컬에서도 제거 (deletable)", () => {
  const local: EntryMap<number> = { gone: { v: 1, t: 1, s: true }, fresh: { v: 2, t: 2, s: false }, kept: { v: 3, t: 3, s: true } }
  const cloud = { kept: { v: 3, t: 3 } }
  const r = pullMerge(local, cloud, new Set(), true)
  assert.ok(!("gone" in r.next))
  assert.deepEqual(r.toUpsert, ["fresh"])
  const r2 = pullMerge(local, cloud, new Set(), false)
  assert.ok("gone" in r2.next)
  const r3 = pullMerge(local, cloud, new Set(["gone"]), true)
  assert.ok("gone" in r3.next)
})
test("재동기화: 대기 중인 로컬 수정은 보존, 클라우드가 더 최신이면 반영", () => {
  const r = pullMerge({ a: { v: 1, t: 5 }, b: { v: 1, t: 5 } }, { a: { v: 2, t: 9 }, b: { v: 2, t: 9 } }, new Set(["a"]), false)
  assert.equal(r.next.a.v, 1)
  assert.equal(r.next.b.v, 2)
})

test("리셋 버킷: 04:00 KST 경계", () => {
  assert.equal(dailyBucket(kst("2026-12-14T03:59:59")), "2026-12-13")
  assert.equal(dailyBucket(kst("2026-12-14T04:00:00")), "2026-12-14")
  assert.equal(dailyBucket(kst("2026-12-14T23:59:59")), "2026-12-14")
})
test("리셋 버킷: ISO 주차와 월요일 경계, 연말/연초", () => {
  assert.equal(weeklyBucket(kst("2026-12-14T12:00:00")), "2026-W51") // 월요일
  assert.equal(weeklyBucket(kst("2026-12-14T03:00:00")), "2026-W50")
  assert.equal(weeklyBucket(kst("2026-12-20T12:00:00")), "2026-W51")
  assert.equal(weeklyBucket(kst("2026-12-28T12:00:00")), "2026-W53")
  assert.equal(weeklyBucket(kst("2027-01-03T12:00:00")), "2026-W53")
  assert.equal(weeklyBucket(kst("2027-01-04T12:00:00")), "2027-W01")
})
test("다음 리셋 시각", () => {
  assert.equal(nextDailyReset(kst("2026-12-14T10:00:00")), kst("2026-12-15T04:00:00"))
  assert.equal(nextDailyReset(kst("2026-12-14T03:00:00")), kst("2026-12-14T04:00:00"))
  assert.equal(nextWeeklyReset(kst("2026-12-14T10:00:00")), kst("2026-12-21T04:00:00"))
  assert.equal(nextWeeklyReset(kst("2026-12-20T10:00:00")), kst("2026-12-21T04:00:00"))
})
test("체크 유효성: 버킷이 바뀌면 미완료", () => {
  const item = { completed: true, reset_bucket: "2026-12-14" }
  assert.equal(isChecked(item, "daily", kst("2026-12-14T10:00:00")), true)
  assert.equal(isChecked(item, "daily", kst("2026-12-15T05:00:00")), false)
  assert.equal(isChecked({ completed: true, reset_bucket: "once" }, "once", Date.now()), true)
})

test("재화: 돌파 단계 변환과 부족/활력 계산", () => {
  assert.equal(ascensionStageForLevel(1), 0)
  assert.equal(ascensionStageForLevel(20), 0)
  assert.equal(ascensionStageForLevel(21), 1)
  assert.equal(ascensionStageForLevel(80), 5)
  assert.equal(ascensionStageForLevel(81), 6)
  const costs = [
    { character_id: "c", material_id: "core", usage_type: "ascension", stage_level: 1, quantity: 2 },
    { character_id: "c", material_id: "core", usage_type: "ascension", stage_level: 2, quantity: 4 },
    { character_id: "c", material_id: "core", usage_type: "ascension", stage_level: 3, quantity: 8 },
    { character_id: "c", material_id: "book", usage_type: "skill_ult", stage_level: 2, quantity: 3 },
    { character_id: "c", material_id: "book", usage_type: "skill_ult", stage_level: 3, quantity: 5 },
    { character_id: "x", material_id: "core", usage_type: "ascension", stage_level: 1, quantity: 99 },
  ]
  const mats = [
    { id: "core", name_ko: "코어", category: "ascension", stamina_cost: 40, avg_drop_per_run: 2.5, open_days: null, farm_location: null },
    { id: "book", name_ko: "책", category: "skill", stamina_cost: null, avg_drop_per_run: null, open_days: null, farm_location: null },
  ]
  const roster = [{ characterId: "c", currentLevel: 1, targetLevel: 60, skillLevels: { basic: 1, active: 1, ult: 1 }, targetSkills: { basic: 1, active: 1, ult: 3 } }]
  const r = calcShortfall(roster, costs, mats, { core: 3 })
  const core = r.rows.find((x) => x.materialId === "core")!
  assert.equal(core.need, 14) // stage 1..3
  assert.equal(core.shortfall, 11)
  assert.equal(core.runs, 5) // ceil(11/2.5)
  assert.equal(core.stamina, 200)
  const book = r.rows.find((x) => x.materialId === "book")!
  assert.equal(book.need, 8)
  assert.equal(book.stamina, null) // 드랍 정보 없음
  assert.equal(r.totalStamina, 200)
  const done = calcShortfall(roster, costs, mats, { core: 100, book: 100 })
  assert.equal(done.totalStamina, 0)
  assert.ok(done.rows.every((x) => x.shortfall === 0))
})

const N = (id: string, parentId: string | null, type: CaseNode["type"], sortOrder = 0, req: string[] = []): CaseNode => ({
  id, parentId, type, sortOrder, requiredClueIds: req, isSpoiler: false,
})
const nodes = [
  N("root", null, "scene"), N("A", "root", "choice", 1), N("B", "root", "choice", 2),
  N("A1", "A", "deduction", 1, ["k1", "k2"]), N("endA", "A1", "ending"), N("endB", "B", "ending"),
]
const apply = (states: StateMap, changes: { nodeId: string; state: "selected" | "visited" | "completed" }[], t: number) => {
  for (const c of changes) states[c.nodeId] = { state: c.state, t }
}

test("분기: 선택 시 경로 selected, 형제 가지는 visited로 강등(기록 유지)", () => {
  const g = buildGraph(nodes)
  const s: StateMap = {}
  apply(s, selectNode(g, s, "A"), 1)
  assert.equal(s.root?.state, "selected")
  assert.equal(s.A?.state, "selected")
  apply(s, selectNode(g, s, "B"), 2)
  assert.equal(s.A?.state, "visited") // 지워지지 않음
  assert.equal(s.B?.state, "selected")
  const path = activePath(g, s)
  assert.deepEqual([...path].sort(), ["B", "root"])
  assert.equal(nodeStatus("A", path, s), "visited")
  assert.equal(nodeStatus("A1", path, s), "unexplored")
  assert.equal(edgeStatus("B", path, s), "active")
})
test("분기: 엔딩 completed는 다른 분기를 골라도 유지, 경로 비활성", () => {
  const g = buildGraph(nodes)
  const s: StateMap = {}
  apply(s, selectNode(g, s, "endB"), 1)
  assert.equal(s.endB?.state, "completed")
  apply(s, selectNode(g, s, "A"), 2)
  assert.equal(s.endB?.state, "completed")
  assert.equal(s.B?.state, "visited")
  const path = activePath(g, s)
  assert.ok(path.has("A") && !path.has("endB"))
  assert.equal(nodeStatus("endB", path, s), "visited")
  // 다시 엔딩 선택 → 최근 선택 기준 활성
  apply(s, selectNode(g, s, "endB"), 3)
  assert.ok(activePath(g, s).has("endB"))
  assert.equal(s.A?.state, "visited")
})
test("분기: 깊은 가지의 selected 후손도 강등", () => {
  const g = buildGraph(nodes)
  const s: StateMap = {}
  apply(s, selectNode(g, s, "A1"), 1)
  assert.equal(s.A1?.state, "selected")
  apply(s, selectNode(g, s, "B"), 2)
  assert.equal(s.A?.state, "visited")
  assert.equal(s.A1?.state, "visited")
})
test("퍼즐 해금과 접근/스포일러 쉴드", () => {
  assert.equal(isPuzzleUnlocked(["k1", "k2"], new Set(["k1"])), false)
  assert.equal(isPuzzleUnlocked(["k1", "k2"], new Set(["k1", "k2", "z"])), true)
  const g = buildGraph(nodes)
  const s: StateMap = {}
  const opts = { spoilerUnlocked: false, caseDefaultSpoiler: true }
  assert.equal(nodeAccess(g, "root", s, new Set(), opts).revealed, true)
  assert.equal(nodeAccess(g, "A", s, new Set(), opts).reachable, false)
  assert.equal(nodeAccess(g, "A", s, new Set(), opts).revealed, false)
  apply(s, selectNode(g, s, "A"), 1)
  const a1 = nodeAccess(g, "A1", s, new Set(["k1"]), opts)
  assert.equal(a1.reachable, true)
  assert.equal(a1.puzzleLocked, true)
  assert.equal(a1.selectable, false)
  assert.equal(a1.outcomeRevealed, false)
  assert.equal(nodeAccess(g, "A1", s, new Set(["k1", "k2"]), opts).selectable, true)
  assert.equal(nodeAccess(g, "endA", s, new Set(), { ...opts, spoilerUnlocked: true }).revealed, true)
})
test("레이아웃: 겹치지 않는 자동 배치 / layout_meta 우선", () => {
  const g = buildGraph(nodes)
  const pos = layoutGraph(g, { A: { x: 900, y: 900 } })
  assert.deepEqual(pos.get("A"), { x: 900, y: 900 })
  assert.notEqual(pos.get("endA")!.x, pos.get("endB")!.x)
  assert.equal(pos.get("root")!.y, 0)
})
test("자유 수첩: 손상 데이터 정리와 퍼즐 상태", () => {
  const b = sanitizeCustomBoard(
    [{ id: "1", type: "scene", title: "a", x: 1, y: 2 }, { id: "2", type: "puzzle", title: "p", x: 0, y: 0 }, { id: "3", type: "bad" }, null],
    [{ id: "e", source: "1", target: "2" }, { id: "x", source: "1", target: "zzz" }, { id: "s", source: "1", target: "1" }],
    [{ id: "c1", title: "t", linked_node_id: "2", collected: true }, { id: "c2", title: "u", linked_node_id: "none" }],
  )
  assert.equal(b.nodes.length, 2)
  assert.equal(b.edges.length, 1)
  assert.equal(b.clues[1].linked_node_id, null)
  assert.deepEqual(customPuzzleState("2", b.clues), { slots: 1, filled: 1, unlocked: true })
  assert.equal(customPuzzleState("1", b.clues).unlocked, false)
})

test("파티 매칭: 메인/대체/미보유", () => {
  const members = [
    { slot: 1, characterId: "a", altIds: [] }, { slot: 2, characterId: "b", altIds: ["b2"] },
    { slot: 3, characterId: "c", altIds: [] }, { slot: 4, characterId: "d", altIds: ["d2"] },
  ]
  const m = matchParty(members, new Set(["a", "b2", "c", "d"]))
  assert.equal(m.ok, true)
  assert.equal(m.usesAlt, true)
  assert.equal(m.slots[1].status, "alt")
  assert.equal(matchParty(members, new Set(["a", "c", "d"])).ok, false)
  assert.equal(matchParty([], new Set()).ok, false)
})
test("촉매: 14코스트 경계와 슬롯당 3개, 시너지 집계", () => {
  const cost = { a: 4, b: 4, c: 3, d: 3, e: 1 }
  const ok = evaluateCatalystPlan({ slots: [{ slot: 1, catalyst_ids: ["a", "b"] }, { slot: 2, catalyst_ids: ["c", "d"] }] }, cost)
  assert.equal(ok.totalCost, 14)
  assert.equal(ok.ok, true)
  assert.equal(evaluateCatalystPlan({ slots: [{ slot: 1, catalyst_ids: ["a", "b"] }, { slot: 2, catalyst_ids: ["c", "d", "e"] }] }, cost).ok, false)
  assert.equal(evaluateCatalystPlan({ slots: [{ slot: 1, catalyst_ids: ["e", "e", "e", "e"] }] }, cost).ok, false)
  assert.equal(evaluateCatalystPlan({ slots: [{ slot: 1, catalyst_ids: ["zzz"] }] }, cost).ok, false)
  const syn = aggregateSynergy([{ catalystIds: ["a", "b"] }, { catalystIds: ["c"] }], { a: ["출혈"], b: ["출혈", "그로기"], c: ["그로기"] })
  assert.deepEqual(syn.map((s) => [s.tag, s.count, s.active]), [["그로기", 2, true], ["출혈", 2, true]])
})
test("공유 코드 형식", () => {
  const code = makeShareCode((n) => Uint8Array.from({ length: n }, (_, i) => i * 37 + 5))
  assert.match(code, SHARE_CODE_RE)
})

test("레이아웃: 촘촘한 좌표는 겹치지 않게 아래로 밀어낸다", () => {
  const out = resolveOverlaps(new Map([["a", { x: 0, y: 0 }], ["b", { x: 10, y: 20 }], ["c", { x: 600, y: 20 }]]))
  assert.ok(out.get("b")!.y >= out.get("a")!.y + 170)
  assert.equal(out.get("c")!.y, 20) // 멀리 떨어진 열은 그대로
})
