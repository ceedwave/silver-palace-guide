import assert from "node:assert/strict"
import { test } from "node:test"

import { collectApprovalRows, withPublishState } from "../src/lib/automation/apply"
import { buildReviewEmbed, sendDiscord } from "../src/lib/automation/discord"
import { diffRow, stableStringify, summarizeDiffs } from "../src/lib/automation/diff"
import { buildGeminiRequest, extractWithGemini, parseGeminiResponse } from "../src/lib/automation/gemini"
import { detectChange, normalizeContent, sha256Hex } from "../src/lib/automation/hash"
import { parseTrackBPayload } from "../src/lib/automation/payload"
import { resolveExtraction, type Lookups } from "../src/lib/automation/resolve"
import { checkSecret, extractSecret, secretMatches } from "../src/lib/automation/secret"
import type { AutomationSource } from "../src/lib/automation/sources"
import type { AutomationStore, RunInsert } from "../src/lib/automation/store"
import { tagsForTable } from "../src/lib/automation/tags"
import { runTrackA } from "../src/lib/automation/track-a"
import { runTrackB } from "../src/lib/automation/track-b"

// ── 시크릿 ────────────────────────────────────────────────
test("시크릿: 미설정/불일치/일치, 길이가 달라도 예외 없이 상수시간 비교", () => {
  assert.equal(checkSecret(undefined, "x"), "unconfigured")
  assert.equal(checkSecret("", "x"), "unconfigured")
  assert.equal(checkSecret("s3cret", ""), "unauthorized")
  assert.equal(checkSecret("s3cret", "s3cre"), "unauthorized")
  assert.equal(checkSecret("s3cret", "s3cret-longer-than-expected-value-0123456789"), "unauthorized")
  assert.equal(checkSecret("s3cret", "s3cret"), "ok")
  assert.equal(secretMatches("a", "a"), true)
  assert.equal(secretMatches("a", "b"), false)
})
test("시크릿: Bearer 또는 커스텀 헤더에서 추출", () => {
  const h = (m: Record<string, string>) => ({ get: (k: string) => m[k.toLowerCase()] ?? null })
  assert.equal(extractSecret(h({ authorization: "Bearer abc " }), "x-automation-secret"), "abc")
  assert.equal(extractSecret(h({ authorization: "bearer abc" }), "x-automation-secret"), "abc")
  assert.equal(extractSecret(h({ "x-automation-secret": " zzz " }), "x-automation-secret"), "zzz")
  assert.equal(extractSecret(h({}), "x-automation-secret"), "")
})

// ── 해시 변경 감지 ────────────────────────────────────────
test("정규화: 마크업·공백 변화에는 해시가 흔들리지 않고 본문 변경에는 달라진다", () => {
  const a = normalizeContent("<html><script>var t=1</script><p>신규   캐릭터 &amp; 쿠폰</p><!-- ad --></html>")
  const b = normalizeContent("<div>\n신규 캐릭터\t& 쿠폰</div><style>.a{}</style>")
  assert.equal(a, "신규 캐릭터 & 쿠폰")
  assert.equal(sha256Hex(a), sha256Hex(b))
  assert.notEqual(sha256Hex(a), sha256Hex(normalizeContent("신규 캐릭터 & 쿠폰 2")))
})
test("변경 감지: new / noop / changed", () => {
  const h = sha256Hex("x")
  assert.equal(detectChange(null, h), "new")
  assert.equal(detectChange(h, h), "noop")
  assert.equal(detectChange(sha256Hex("y"), h), "changed")
})

// ── Diff ─────────────────────────────────────────────────
test("Diff: 신규/수정/동일, 키 순서 무관, 메타 필드 무시", () => {
  assert.equal(stableStringify({ b: 1, a: [2, { d: 1, c: 2 }] }), stableStringify({ a: [2, { c: 2, d: 1 }], b: 1 }))
  const create = diffRow(null, { slug: "a", name_ko: "A", id: "x" })
  assert.equal(create.kind, "create")
  assert.deepEqual(create.changes.map((c) => c.field), ["slug", "name_ko"])
  const before = { slug: "a", name_ko: "A", tags: ["x"], skills: { k: 1, j: 2 }, updated_at: "1" }
  const upd = diffRow(before, { slug: "a", name_ko: "B", tags: ["x"], skills: { j: 2, k: 1 }, updated_at: "2" })
  assert.equal(upd.kind, "update")
  assert.deepEqual(upd.changes, [{ field: "name_ko", before: "A", after: "B" }])
  assert.equal(diffRow(before, { ...before, updated_at: "3" }).kind, "same")
  assert.deepEqual(summarizeDiffs([create, upd, diffRow(before, before)]), { creates: 1, updates: 1, fields: 3 })
})

// ── 인메모리 스토어 ───────────────────────────────────────
const CAT_A = { id: "11111111-1111-4111-8111-111111111111", cost: 4 }
const CAT_B = { id: "22222222-2222-4222-8222-222222222222", cost: 4 }
const CAT_C = { id: "33333333-3333-4333-8333-333333333333", cost: 4 }
const CAT_D = { id: "44444444-4444-4444-8444-444444444444", cost: 3 }
const CHARS = ["a", "b", "c", "d"].map((s, i) => [s, `aaaaaaaa-aaaa-4aaa-8aaa-00000000000${i}`] as const)

function fakeStore(over: Partial<AutomationStore> & { existing?: Record<string, Record<string, unknown>[]> } = {}) {
  const runs: RunInsert[] = []
  let n = 0
  const cats = new Map([["cat-a", CAT_A], ["cat-b", CAT_B], ["cat-c", CAT_C], ["cat-d", CAT_D]])
  const store: AutomationStore = {
    latestSourceHash: async () => null,
    insertRun: async (r) => (runs.push(r), `run-${++n}`),
    lastPublishCheck: async () => null,
    deactivateExpiredCodes: async () => [],
    publishedBetween: async () => [],
    findExisting: async (table, field, values) => (over.existing?.[table] ?? []).filter((r) => values.includes(String(r[field]))),
    characterIdsBySlug: async (slugs) => new Map(CHARS.filter(([s]) => slugs.includes(s))),
    catalystsBySlug: async (slugs) => new Map([...cats].filter(([s]) => slugs.includes(s))),
    catalystCostsById: async (ids) => new Map([...cats.values()].filter((c) => ids.includes(c.id)).map((c) => [c.id, c.cost])),
    newId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
    ...over,
  }
  return { store, runs }
}
const lk = (store: AutomationStore): Lookups => store

const party = (catalystSlots: { slot: number; catalyst_slugs: string[] }[], extra: Record<string, unknown> = {}) => ({
  slug: "p1", title: "테스트 파티", tier_type: "biS",
  members: CHARS.map(([s], i) => ({ slot: i + 1, character_slug: s })),
  catalyst_slots: catalystSlots, ...extra,
})

// ── 트랙 B Zod 무결성 ─────────────────────────────────────
test("무결성: 촉매 합계 ≤ 14 파티는 통과하고 total_cost가 정규화된다", async () => {
  const { store } = fakeStore()
  const r = await resolveExtraction({ party_presets: [party([{ slot: 1, catalyst_slugs: ["cat-a", "cat-b"] }, { slot: 2, catalyst_slugs: ["cat-c"] }])] }, ["party_presets"], lk(store))
  assert.equal(r.rejected.length, 0)
  const row = r.tables.party_presets![0].row as { catalyst_plan: { total_cost: number } }
  assert.equal(row.catalyst_plan.total_cost, 12)
})
test("무결성: 촉매 15코스트 파티는 거부된다", async () => {
  const { store } = fakeStore()
  const r = await resolveExtraction(
    { party_presets: [party([{ slot: 1, catalyst_slugs: ["cat-a", "cat-b"] }, { slot: 2, catalyst_slugs: ["cat-c", "cat-d"] }])] },
    ["party_presets"], lk(store),
  )
  assert.equal(r.tables.party_presets, undefined)
  assert.equal(r.rejected.length, 1)
  assert.match(r.rejected[0].errors.join(" "), /14/)
  assert.match(r.rejected[0].errors.join(" "), /15/)
})
test("무결성: 슬롯당 촉매 4개 · 알 수 없는 slug · 중복 캐릭터 거부", async () => {
  const { store } = fakeStore()
  const four = await resolveExtraction({ party_presets: [party([{ slot: 1, catalyst_slugs: ["cat-d", "cat-d", "cat-d", "cat-d"] }])] }, ["party_presets"], lk(store))
  assert.equal(four.rejected.length, 1)
  const unknown = await resolveExtraction({ party_presets: [party([{ slot: 1, catalyst_slugs: ["nope"] }])] }, ["party_presets"], lk(store))
  assert.match(unknown.rejected[0].errors[0], /알 수 없는 촉매/)
  const dup = await resolveExtraction(
    { party_presets: [{ ...party([]), members: [{ slot: 1, character_slug: "a" }, { slot: 2, character_slug: "a" }] }] },
    ["party_presets"], lk(store),
  )
  assert.equal(dup.rejected.length, 1)
})
test("무결성: 신분 6종 외 값은 거부, 허용 테이블 밖 키는 무시", async () => {
  const { store } = fakeStore()
  const r = await resolveExtraction(
    {
      characters: [
        { slug: "ok", name_ko: "정상", rarity: 5, element: "ignis", role: "dps", identity: "hero" },
        { slug: "bad", name_ko: "비정상", rarity: 5, element: "ignis", role: "dps", identity: "mage" },
      ],
      redeem_codes: [{ code: "SHOULD-IGNORE", rewards: "x" }],
    },
    ["characters"], lk(store),
  )
  assert.equal(r.tables.characters!.length, 1)
  assert.equal(r.tables.redeem_codes, undefined)
  assert.equal(r.rejected.length, 1)
  assert.match(r.rejected[0].errors[0], /identity/)
})
test("무결성: 사건 분기 트리 순환/부모 누락 거부, 정상 트리는 id가 부여된다", async () => {
  const { store } = fakeStore()
  const base = { slug: "c1", chapter_code: "Main 9", title: "사건" }
  const cyc = await resolveExtraction(
    { story_cases: [{ ...base, nodes: [{ key: "a", parent_key: "b", node_type: "scene", title: "A" }, { key: "b", parent_key: "a", node_type: "choice", title: "B" }] }] },
    ["story_cases"], lk(store),
  )
  assert.equal(cyc.rejected.length, 1)
  assert.match(cyc.rejected[0].errors.join(" "), /순환/)
  const orphan = await resolveExtraction({ story_cases: [{ ...base, nodes: [{ key: "a", parent_key: "zzz", node_type: "scene", title: "A" }] }] }, ["story_cases"], lk(store))
  assert.match(orphan.rejected[0].errors.join(" "), /parent_key/)
  const ok = await resolveExtraction(
    {
      story_cases: [{
        ...base,
        nodes: [{ key: "r", node_type: "scene", title: "R" }, { key: "d", parent_key: "r", node_type: "deduction", title: "D", required_clue_keys: ["k"] }],
        clues: [{ key: "k", title: "단서", clue_type: "evidence", description: "설명" }],
      }],
    },
    ["story_cases"], lk(store),
  )
  assert.equal(ok.rejected.length, 0)
  assert.equal(ok.tables.story_cases!.length, 1)
  assert.equal(ok.tables.story_nodes!.length, 2)
  const d = ok.tables.story_nodes!.find((n) => n.label.includes("D"))!.row as { required_clue_ids: string[]; parent_node_id: string }
  assert.equal(d.required_clue_ids.length, 1)
  assert.ok(d.parent_node_id)
})
test("기존 행 병합: 달라진 필드만 Diff, 동일하면 건너뜀", async () => {
  const existing = { slug: "rex", name_ko: "렉스", name_en: null, aliases: [], rarity: 5, element: "fulmen", role: "dps", identity: "hero", summary: "옛 요약", base_stats: { hp: 1 }, skills: [], synergy_guide: {}, constellations: [], status: "published", patch_version: "1.0", id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", created_at: "x" }
  const { store } = fakeStore({ existing: { characters: [existing] } })
  const r = await resolveExtraction({ characters: [{ slug: "rex", name_ko: "렉스", summary: "새 요약", skills: [], aliases: [] }] }, ["characters"], lk(store))
  const e = r.tables.characters![0]
  assert.equal(e.kind, "update")
  assert.deepEqual(e.changes, [{ field: "summary", before: "옛 요약", after: "새 요약" }])
  assert.deepEqual((e.row as { base_stats: unknown }).base_stats, { hp: 1 }) // LLM이 생략한 필드는 유지
  const same = await resolveExtraction({ characters: [{ slug: "rex", summary: "옛 요약" }] }, ["characters"], lk(store))
  assert.equal(same.tables.characters, undefined)
  assert.equal(same.rejected.length, 0)
})
test("리딤코드: 대문자 정규화 후 기존 행과 비교", async () => {
  const { store } = fakeStore({ existing: { redeem_codes: [{ code: "HELLO", rewards: "a", expires_at: null, is_active: true, source_url: null }] } })
  const r = await resolveExtraction({ redeem_codes: [{ code: "hello", rewards: "b" }] }, ["redeem_codes"], lk(store))
  assert.equal(r.tables.redeem_codes![0].kind, "update")
  assert.deepEqual(r.tables.redeem_codes![0].changes.map((c) => c.field), ["rewards"])
})

// ── 트랙 B 파이프라인 ─────────────────────────────────────
const SRC: AutomationSource = { id: "s", name: "소스", url: "https://example.com/n", enabled: true, kind: "codes", tables: ["redeem_codes"] }
const RAW = { redeem_codes: [{ code: "NEWCODE1", rewards: "다이아 100" }] }

test("트랙 B: 해시가 같으면 noop 기록 후 LLM·Discord 호출 0회", async () => {
  const text = "같은 본문"
  const { store, runs } = fakeStore({ latestSourceHash: async () => sha256Hex(normalizeContent(text)) })
  let llm = 0
  let notified = 0
  const out = await runTrackB({
    store, sources: [SRC], fetchText: async () => text,
    extract: async () => (llm++, RAW), notify: async () => (notified++, { sent: true }),
  })
  assert.equal(out[0].status, "noop")
  assert.equal(llm, 0)
  assert.equal(notified, 0)
  assert.equal(runs.length, 1)
  assert.equal(runs[0].status, "noop")
  assert.equal((runs[0].extracted_payload as { source_hash: string }).source_hash, sha256Hex(text))
})
test("트랙 B: 변경 감지 → 추출 → pending_review 적재 + Discord 알림", async () => {
  const { store, runs } = fakeStore({ latestSourceHash: async () => "old-hash" })
  const sent: unknown[] = []
  const out = await runTrackB({
    store, sources: [SRC], fetchText: async () => "<p>새 쿠폰 NEWCODE1</p>", extract: async () => RAW, model: "m",
    notify: async (p) => (sent.push(p), { sent: true }), siteUrl: "https://site.test",
  })
  assert.equal(out[0].status, "pending_review")
  assert.equal(out[0].entries, 1)
  assert.equal(runs[0].status, "pending_review")
  const payload = parseTrackBPayload(runs[0].extracted_payload)!
  assert.equal(payload.tables.redeem_codes![0].label, "NEWCODE1")
  assert.equal(payload.model, "m")
  assert.equal(sent.length, 1)
  assert.match(JSON.stringify(sent[0]), /https:\/\/site\.test\/admin\/review\/run-1/)
})
test("트랙 B: 전부 검증 실패면 failed, 키 미설정이면 failed(해시 미확정), dryRun은 기록하지 않음", async () => {
  const bad = { redeem_codes: [{ code: "bad code!", rewards: "x" }] }
  const a = fakeStore()
  const o1 = await runTrackB({ store: a.store, sources: [SRC], fetchText: async () => "본문1", extract: async () => bad })
  assert.equal(o1[0].status, "failed")
  assert.equal(a.runs[0].status, "failed")
  const b = fakeStore()
  const o2 = await runTrackB({ store: b.store, sources: [SRC], fetchText: async () => "본문2", extract: null })
  assert.equal(o2[0].status, "failed")
  assert.match(o2[0].error!, /GEMINI_API_KEY/)
  const c = fakeStore()
  const o3 = await runTrackB({ store: c.store, sources: [SRC], fetchText: async () => "본문3", extract: async () => RAW, dryRun: true })
  assert.equal(o3[0].status, "pending_review")
  assert.equal(c.runs.length, 0)
})
test("트랙 B: 소스 비활성/URL 없음이면 아무 일도 하지 않고, 가져오기 실패는 failed로 격리", async () => {
  const { store, runs } = fakeStore()
  assert.deepEqual(await runTrackB({ store, sources: [{ ...SRC, enabled: false }, { ...SRC, url: "" }], fetchText: async () => "x", extract: null }), [])
  const out = await runTrackB({ store, sources: [SRC, { ...SRC, id: "s2", url: "https://example.com/2" }], fetchText: async (u) => { if (u.endsWith("/n")) throw new Error("boom"); return "ok" }, extract: async () => RAW })
  assert.equal(out[0].status, "failed")
  assert.equal(out[1].status, "pending_review")
  assert.equal(runs.length, 2)
})

// ── 트랙 A ───────────────────────────────────────────────
test("트랙 A: 만료 코드 정리 + 예약 공개 도래분 태그 무효화 + 점검 시각 기록", async () => {
  const now = new Date("2026-12-14T10:00:00Z")
  let since = ""
  const { store, runs } = fakeStore({
    lastPublishCheck: async () => "2026-12-14T09:00:00.000Z",
    deactivateExpiredCodes: async () => ["OLD1", "OLD2"],
    publishedBetween: async (table, s) => ((since = s), table === "characters" ? [{ slug: "newbie", publish_at: "2026-12-14T09:30:00Z" }] : []),
  })
  const tags: string[] = []
  const r = await runTrackA({ store, revalidate: (t) => tags.push(t), now: () => now })
  assert.deepEqual(r.expiredCodes, ["OLD1", "OLD2"])
  assert.equal(since, "2026-12-14T09:00:00.000Z")
  for (const t of ["codes", "home", "characters", "character:newbie"]) assert.ok(tags.includes(t), t)
  assert.equal(runs[0].status, "success")
  assert.equal((runs[0].extracted_payload as { checked_until: string }).checked_until, now.toISOString())
})
test("트랙 A: 변경 없으면 noop, dryRun은 쓰기·무효화 없음", async () => {
  const a = fakeStore()
  const tags: string[] = []
  await runTrackA({ store: a.store, revalidate: (t) => tags.push(t) })
  assert.equal(a.runs[0].status, "noop")
  assert.equal(tags.length, 0)
  const b = fakeStore({ deactivateExpiredCodes: async () => { throw new Error("호출되면 안 됨") } })
  const r = await runTrackA({ store: b.store, revalidate: () => assert.fail("무효화 금지"), dryRun: true })
  assert.equal(r.dryRun, true)
  assert.equal(b.runs.length, 0)
})
test("태그 매핑: 규약 태그만 생성", () => {
  assert.deepEqual(tagsForTable("party_presets", [{ slug: "p1" }]).sort(), ["parties", "party:p1"])
  assert.ok(tagsForTable("redeem_codes").includes("codes"))
  assert.ok(tagsForTable("catalysts").includes("gear"))
})

// ── Discord ──────────────────────────────────────────────
test("Discord: Embed 한도 준수 + 검수 링크, Webhook 미설정은 스킵", async () => {
  const entries = Array.from({ length: 30 }, (_, i) => ({ row: {}, kind: "update" as const, label: `항목 ${i} ${"가".repeat(300)}`, changes: [{ field: "f", before: "a".repeat(100), after: "b".repeat(100) }], warnings: [] }))
  const payload = { version: 1 as const, source_id: "s", source_name: "S".repeat(400), source_hash: "h".repeat(64), model: null, tables: { characters: entries, motives: entries }, rejected: [{ table: "characters", label: "x", errors: ["e".repeat(2000)] }] }
  const d = buildReviewEmbed({ runId: "0123456789abcdef", payload, siteUrl: "https://site.test", now: new Date("2026-01-01T00:00:00Z") })
  const e = d.embeds[0]
  assert.ok(e.title.length <= 256)
  assert.ok(e.description.length <= 4096)
  assert.ok(e.fields.length <= 25)
  for (const f of e.fields) assert.ok(f.name.length <= 256 && f.value.length <= 1024)
  assert.equal(e.url, "https://site.test/admin/review/0123456789abcdef")
  assert.match(e.description, /\/admin\/review\/0123456789abcdef/)
  assert.deepEqual(await sendDiscord(undefined, d), { sent: false, skipped: true })
  let body = ""
  const ok = await sendDiscord("https://discord.test/hook", d, (async (_u: unknown, init: RequestInit) => ((body = String(init.body)), new Response(null, { status: 204 }))) as typeof fetch)
  assert.equal(ok.sent, true)
  assert.ok(JSON.parse(body).embeds)
  const err = await sendDiscord("https://discord.test/hook", d, (async () => new Response("no", { status: 500 })) as typeof fetch)
  assert.deepEqual(err, { sent: false, error: "Discord 500" })
})

// ── Gemini ───────────────────────────────────────────────
test("Gemini: 요청은 JSON MIME + responseSchema, 응답 파싱·오류 처리·재시도", async () => {
  const req = buildGeminiRequest({ ...SRC, tables: ["catalysts", "redeem_codes"] }, "본문")
  assert.equal(req.generationConfig.responseMimeType, "application/json")
  const schema = req.generationConfig.responseSchema as { properties: Record<string, unknown> }
  assert.deepEqual(Object.keys(schema.properties), ["catalysts", "redeem_codes"])
  const ok = { candidates: [{ finishReason: "STOP", content: { parts: [{ text: '{"redeem_codes":[]}' }] } }] }
  assert.deepEqual(parseGeminiResponse(ok), { redeem_codes: [] })
  assert.throws(() => parseGeminiResponse({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }), /JSON/)
  assert.throws(() => parseGeminiResponse({ candidates: [] }), /빈 응답/)
  assert.throws(() => parseGeminiResponse({ promptFeedback: { blockReason: "SAFETY" } }), /차단/)
  let calls = 0
  const flaky = (async () => (++calls === 1 ? new Response("x", { status: 503 }) : new Response(JSON.stringify(ok), { status: 200 }))) as unknown as typeof fetch
  assert.deepEqual(await extractWithGemini({ apiKey: "k", model: "m" }, SRC, "t", flaky), { redeem_codes: [] })
  assert.equal(calls, 2)
})

// ── 승인 적용 ────────────────────────────────────────────
test("승인: payload 재검증(변조 거부)과 공개 상태 부여", () => {
  const entry = { row: { code: "NEW1", rewards: "r", is_active: true, expires_at: null, source_url: null }, kind: "create", label: "NEW1", changes: [], warnings: [] }
  const payload = { version: 1, source_id: "s", source_name: "S", source_hash: "abc", model: null, tables: { redeem_codes: [entry] }, rejected: [] }
  const ok = collectApprovalRows(payload, { kind: "now" })!
  assert.equal(ok.errors.length, 0)
  assert.equal(ok.rows.get("redeem_codes")!.length, 1)
  const tampered = collectApprovalRows({ ...payload, tables: { redeem_codes: [{ ...entry, row: { code: "bad code", rewards: "" } }] } }, { kind: "now" })!
  assert.equal(tampered.errors.length, 1)
  assert.equal(collectApprovalRows({ nope: 1 }, { kind: "now" }), null)
  const now = withPublishState("characters", { slug: "a" }, { kind: "now" }, "h")
  assert.deepEqual([now.status, now.publish_at, now.source_hash], ["published", null, "h"])
  const sched = withPublishState("party_presets", { slug: "a" }, { kind: "scheduled", publishAt: "2027-01-01T00:00:00Z" }, "h")
  assert.equal(sched.publish_at, "2027-01-01T00:00:00Z")
  assert.equal("status" in withPublishState("redeem_codes", { code: "A" }, { kind: "now" }, "h"), false)
})
