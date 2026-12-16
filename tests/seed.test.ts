import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

import { backupSchema, MASTER_TABLES, ROW_SCHEMAS, type MasterTable } from "../src/lib/validators/backup"

// 관리자 /admin/import-export에서 그대로 임포트하는 론칭 시드 — 임포트 전 단계에서 깨지지 않도록 회귀 검증
const SEED_PATH = new URL("../data/launch-seed-v1.0.json", import.meta.url)
const raw: unknown = JSON.parse(readFileSync(SEED_PATH, "utf8"))

type Row = Record<string, unknown> & { id: string }

const parsedBackup = backupSchema.safeParse(raw)
const tables = (parsedBackup.success ? parsedBackup.data.tables : {}) as Partial<Record<MasterTable, unknown[]>>
const rows = (t: MasterTable) => (tables[t] ?? []) as Row[]
const ids = (t: MasterTable) => new Set(rows(t).map((r) => r.id))

test("시드: backupSchema 통과", () => {
  assert.ok(parsedBackup.success, parsedBackup.success ? "" : parsedBackup.error.message)
  for (const t of MASTER_TABLES) assert.ok(rows(t).length > 0, `${t} 테이블이 비어 있습니다.`)
})

test("시드: 모든 행이 ROW_SCHEMAS 검증 통과 + 테이블 내 id 유일", () => {
  for (const t of MASTER_TABLES) {
    const seen = new Set<string>()
    rows(t).forEach((row, i) => {
      const r = ROW_SCHEMAS[t].safeParse(row)
      assert.ok(r.success, r.success ? "" : `${t}[${i}]: ${r.error.message}`)
      assert.ok(typeof row.id === "string" && !seen.has(row.id), `${t}[${i}]: id 누락 또는 중복 (${row.id})`)
      seen.add(row.id)
    })
  }
})

test("시드: 자연 키(slug · term_ko) 중복 없음", () => {
  for (const [t, key] of [
    ["characters", "slug"],
    ["motives", "slug"],
    ["materials", "slug"],
    ["glossary_terms", "term_ko"],
  ] as const) {
    const values = rows(t).map((r) => r[key])
    assert.equal(new Set(values).size, values.length, `${t}.${key} 중복`)
  }
})

test("시드: 배너 기간 순서 (시작 < 종료, 1.0 후반부는 전반부 종료 이후 시작)", () => {
  const banners = rows("banners") as (Row & { title: string; starts_at: string; ends_at: string; patch_version: string })[]
  for (const b of banners) assert.ok(Date.parse(b.starts_at) < Date.parse(b.ends_at), `${b.title}: 시작 ≥ 종료`)

  const find = (needle: string) => {
    const b = banners.find((x) => x.title.includes(needle))
    assert.ok(b, `'${needle}' 배너가 없습니다.`)
    return b
  }
  const cinderella = find("신데렐라")
  const redRose = find("붉은 장미")
  const bunsen = find("분젠")
  assert.ok(Date.parse(redRose.starts_at) > Date.parse(cinderella.ends_at), "붉은 장미 배너가 신데렐라 배너 종료 전에 시작합니다.")
  assert.ok(Date.parse(bunsen.starts_at) > Date.parse(redRose.ends_at), "1.1 분젠 배너가 1.0 후반부 종료 전에 시작합니다.")
  assert.equal(bunsen.patch_version, "1.1")
})

test("시드: FK 참조 무결성 (추천 · 재화 매핑 · 배너 픽업)", () => {
  const characters = ids("characters")
  const motives = ids("motives")
  const materials = ids("materials")
  const equipmentSets = ids("equipment_sets")
  const epiphanies = ids("epiphanies")
  const expectIn = (set: Set<string>, id: unknown, where: string) => assert.ok(set.has(id as string), `${where}: 존재하지 않는 참조 ${id}`)

  rows("character_motive_recs").forEach((r, i) => {
    expectIn(characters, r.character_id, `character_motive_recs[${i}].character_id`)
    expectIn(motives, r.motive_id, `character_motive_recs[${i}].motive_id`)
  })
  rows("character_equipment_recs").forEach((r, i) => {
    expectIn(characters, r.character_id, `character_equipment_recs[${i}].character_id`)
    if (r.equipment_set_id != null) expectIn(equipmentSets, r.equipment_set_id, `character_equipment_recs[${i}].equipment_set_id`)
    if (r.epiphany_id != null) expectIn(epiphanies, r.epiphany_id, `character_equipment_recs[${i}].epiphany_id`)
  })
  rows("character_materials").forEach((r, i) => {
    expectIn(characters, r.character_id, `character_materials[${i}].character_id`)
    expectIn(materials, r.material_id, `character_materials[${i}].material_id`)
  })
  rows("banners").forEach((b, i) => {
    // 캐릭터 배너는 캐릭터, 동기 카드 배너는 동기 카드를 픽업해야 홈 카드가 올바르게 연결됨
    const pool = b.banner_type === "motive" ? motives : characters
    for (const id of b.featured_ids as string[]) expectIn(pool, id, `banners[${i}].featured_ids`)
  })
})
