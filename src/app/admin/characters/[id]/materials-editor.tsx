"use client"

import { Pencil } from "lucide-react"

import { Field, NativeSelect, NumberInput } from "@/components/admin/fields"
import { DeleteButton, SubmitButton } from "@/components/admin/form-parts"
import { DataTable, EmptyRow, Td, Th } from "@/components/admin/page-parts"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import { MATERIAL_USAGE_LABELS } from "@/lib/constants/admin"
import type { CharacterMaterialRow } from "@/types/database"

import { deleteCharacterMaterial, saveCharacterMaterial } from "../actions"

type Lite = { id: string; name_ko: string; category: string }
type Draft = Omit<CharacterMaterialRow, "character_id" | "quantity"> & { quantity: number | null }
const EMPTY: Draft = { id: "", material_id: "", usage_type: "ascension", stage_level: 1, quantity: null }
const usageLabel = (k: string) => MATERIAL_USAGE_LABELS.find((u) => u.key === k)?.label ?? k

export function MaterialsEditor({ characterId, rows, materials }: { characterId: string; rows: CharacterMaterialRow[]; materials: Lite[] }) {
  const [d, set, setAll] = useObjectState<Draft>(EMPTY)
  const { pending, run } = useAdminAction()
  const matName = new Map(materials.map((m) => [m.id, m.name_ko]))

  // 재화별 총합 (계산기 미리보기)
  const totals = new Map<string, number>()
  for (const r of rows) totals.set(r.material_id, (totals.get(r.material_id) ?? 0) + r.quantity)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(() => saveCharacterMaterial({ ...d, id: d.id || undefined, character_id: characterId }), {
      success: "저장했습니다. (같은 재화·용도·단계는 덮어씁니다)",
      onSuccess: () => setAll((prev) => ({ ...EMPTY, material_id: prev.material_id, usage_type: prev.usage_type, stage_level: prev.stage_level + 1 })),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <DataTable>
        <thead>
          <tr>
            <Th>용도</Th>
            <Th>단계</Th>
            <Th>재화</Th>
            <Th className="text-right">수량</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => (
              <tr key={r.id}>
                <Td>{usageLabel(r.usage_type)}</Td>
                <Td className="tabular-nums">{r.stage_level}</Td>
                <Td>{matName.get(r.material_id) ?? r.material_id.slice(0, 8)}</Td>
                <Td className="text-right tabular-nums">{r.quantity.toLocaleString()}</Td>
                <Td>
                  <div className="flex gap-1">
                    <Button type="button" size="icon-sm" variant="outline" aria-label="편집" onClick={() => setAll({ ...r })}>
                      <Pencil />
                    </Button>
                    <DeleteButton size="icon-sm" action={() => deleteCharacterMaterial(r.id, characterId)} />
                  </div>
                </Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={5}>등록된 육성 재화 매핑이 없습니다.</EmptyRow>
          )}
        </tbody>
      </DataTable>

      {totals.size ? (
        <div className="bg-muted/40 flex flex-wrap gap-2 rounded-xl border p-3 text-xs">
          <span className="text-muted-foreground font-semibold">총 필요량:</span>
          {[...totals].map(([id, q]) => (
            <span key={id} className="bg-card rounded-md border px-2 py-0.5">
              {matName.get(id) ?? id.slice(0, 8)} <b className="tabular-nums">{q.toLocaleString()}</b>
            </span>
          ))}
        </div>
      ) : null}

      <form onSubmit={submit} className="bg-card grid gap-3 rounded-xl border p-4 md:grid-cols-4">
        <h3 className="text-sm font-semibold md:col-span-4">{d.id ? "매핑 수정" : "매핑 추가"}</h3>
        <Field label="재화" required className="md:col-span-2">
          <NativeSelect value={d.material_id} onChange={(x) => set("material_id", x)} placeholder="선택" options={materials.map((m) => ({ value: m.id, label: `[${m.category}] ${m.name_ko}` }))} />
        </Field>
        <Field label="용도">
          <NativeSelect value={d.usage_type} onChange={(x) => set("usage_type", x as Draft["usage_type"])} options={MATERIAL_USAGE_LABELS.map((u) => ({ value: u.key, label: u.label }))} />
        </Field>
        <Field label="단계" hint="돌파 1~6 / 스킬 Lv 2~10">
          <NumberInput value={d.stage_level} min={1} max={20} onChange={(x) => set("stage_level", x ?? 1)} />
        </Field>
        <Field label="수량" required>
          <NumberInput value={d.quantity} min={1} onChange={(x) => set("quantity", x)} />
        </Field>
        <div className="flex items-end gap-2 md:col-span-3">
          <SubmitButton pending={pending} disabled={!d.material_id || !d.quantity}>
            {d.id ? "수정 저장" : "추가"}
          </SubmitButton>
          {d.id ? (
            <Button type="button" variant="ghost" onClick={() => setAll(EMPTY)}>
              취소
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  )
}
