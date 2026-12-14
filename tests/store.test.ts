import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"

// 브라우저 API 최소 스텁 (store.ts는 localStorage/window만 사용)
const mem = new Map<string, string>()
const ls = {
  get length() { return mem.size },
  key: (i: number) => [...mem.keys()][i] ?? null,
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
}
Object.assign(globalThis, { localStorage: ls, window: { addEventListener() {}, removeEventListener() {} } })

const store = await import("../src/lib/sync/store")

beforeEach(() => {
  mem.clear()
  store.clearAllSyncData()
})

test("삭제: 동기화된 적 없는 항목은 즉시 제거, 동기화된 항목은 표식(tombstone)을 남긴다", () => {
  store.setItem("customCases", "a", { title: "a", chapter_tag: null, nodes_json: [], edges_json: [], clues_json: [], hypothesis_md: "" })
  store.removeItem("customCases", "a")
  assert.equal("a" in store.getSnapshot("customCases"), false)

  store.setItem("customCases", "b", { title: "b", chapter_tag: null, nodes_json: [], edges_json: [], clues_json: [], hypothesis_md: "" })
  const t = store.getSnapshot("customCases").b.t
  store.markSynced("customCases", [{ key: "b", t }])
  assert.equal(store.getSnapshot("customCases").b.s, true)
  store.removeItem("customCases", "b")
  assert.equal(store.getSnapshot("customCases").b.d, true)
  store.markSynced("customCases", [], ["b"]) // 클라우드 삭제 성공 → 표식 정리
  assert.equal("b" in store.getSnapshot("customCases"), false)
})

test("업로드 도중 다시 수정된 항목은 synced로 표시되지 않는다", async () => {
  store.setItem("materials", "m", 1)
  const t0 = store.getSnapshot("materials").m.t
  await new Promise((r) => setTimeout(r, 5))
  store.setItem("materials", "m", 2) // 업로드 응답 전에 재수정
  store.markSynced("materials", [{ key: "m", t: t0 }])
  assert.equal(store.getSnapshot("materials").m.s, false)
})

test("회원 탈퇴/계정 전환: sp:sync:v1:* 와 레거시 코드 키만 초기화, 다른 키는 보존", () => {
  store.setItem("roster", "c1", { owned: true, constellation: 0, current_level: 1, target_level: 80, skill_levels: { basic: 1, active: 1, ult: 1 }, target_skills: { basic: 8, active: 8, ult: 8 }, equipped_motive_id: null })
  store.setMeta({ linkedUserId: "user-A" })
  mem.set("sp:codes:used", '["X"]')
  mem.set("sp:builder:draft", "{}")
  mem.set("theme", "dark")
  assert.equal(store.getMeta().linkedUserId, "user-A")

  store.clearAllSyncData()
  assert.equal(store.getMeta().linkedUserId, null)
  assert.deepEqual(Object.keys(store.getSnapshot("roster")), [])
  assert.equal([...mem.keys()].some((k) => k.startsWith("sp:sync:v1:")), false)
  assert.equal(mem.has("sp:codes:used"), false)
  assert.equal(mem.get("theme"), "dark")
})

test("저장소 손상 데이터는 빈 컬렉션으로 복구", () => {
  mem.set("sp:sync:v1:materials", "{broken")
  store.clearAllSyncData()
  mem.set("sp:sync:v1:materials", "[1,2]")
  assert.deepEqual(store.getSnapshot("materials"), {})
})
