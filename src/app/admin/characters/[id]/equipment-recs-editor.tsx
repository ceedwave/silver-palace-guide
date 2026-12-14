"use client"

import { Pencil } from "lucide-react"

import { Field, NativeSelect, NumberInput, TagsInput, TextInput } from "@/components/admin/fields"
import { DeleteButton, SubmitButton } from "@/components/admin/form-parts"
import { DataTable, EmptyRow, Td, Th } from "@/components/admin/page-parts"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import type { CharacterEquipmentRecRow } from "@/types/database"

import { deleteEquipmentRec, saveEquipmentRec } from "../actions"

type Lite = { id: string; name_ko: string }
type Draft = Omit<CharacterEquipmentRecRow, "character_id">
const EMPTY: Draft = { id: "", equipment_set_id: null, epiphany_id: null, priority_stats: [], comment: null, sort_order: 0 }

export function EquipmentRecsEditor({
  characterId,
  recs,
  sets,
  epiphanies,
}: {
  characterId: string
  recs: CharacterEquipmentRecRow[]
  sets: Lite[]
  epiphanies: Lite[]
}) {
  const [d, set, setAll] = useObjectState<Draft>(EMPTY)
  const { pending, run } = useAdminAction()
  const setName = new Map(sets.map((s) => [s.id, s.name_ko]))
  const epiName = new Map(epiphanies.map((s) => [s.id, s.name_ko]))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(() => saveEquipmentRec({ ...d, id: d.id || undefined, character_id: characterId }), {
      success: "저장했습니다.",
      onSuccess: () => setAll(EMPTY),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <DataTable>
        <thead>
          <tr>
            <Th>#</Th>
            <Th>4세트 장비</Th>
            <Th>계시</Th>
            <Th>우선 스탯</Th>
            <Th>코멘트</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {recs.length ? (
            recs.map((r) => (
              <tr key={r.id}>
                <Td className="tabular-nums">{r.sort_order}</Td>
                <Td>{r.equipment_set_id ? setName.get(r.equipment_set_id) ?? "—" : "—"}</Td>
                <Td>{r.epiphany_id ? epiName.get(r.epiphany_id) ?? "—" : "—"}</Td>
                <Td className="text-xs">{r.priority_stats.join(" > ")}</Td>
                <Td className="text-muted-foreground max-w-48 truncate text-xs">{r.comment}</Td>
                <Td>
                  <div className="flex gap-1">
                    <Button type="button" size="icon-sm" variant="outline" aria-label="편집" onClick={() => setAll({ ...r })}>
                      <Pencil />
                    </Button>
                    <DeleteButton size="icon-sm" action={() => deleteEquipmentRec(r.id, characterId)} />
                  </div>
                </Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={6}>등록된 장비·계시 추천이 없습니다.</EmptyRow>
          )}
        </tbody>
      </DataTable>

      <form onSubmit={submit} className="bg-card grid gap-3 rounded-xl border p-4 md:grid-cols-2">
        <h3 className="text-sm font-semibold md:col-span-2">{d.id ? "추천 수정" : "추천 추가"}</h3>
        <Field label="4세트 장비">
          <NativeSelect value={d.equipment_set_id} onChange={(x) => set("equipment_set_id", x || null)} placeholder="(없음)" options={sets.map((s) => ({ value: s.id, label: s.name_ko }))} />
        </Field>
        <Field label="계시 (코어 장신구)">
          <NativeSelect value={d.epiphany_id} onChange={(x) => set("epiphany_id", x || null)} placeholder="(없음)" options={epiphanies.map((s) => ({ value: s.id, label: s.name_ko }))} />
        </Field>
        <Field label="우선 스탯 (순서대로)">
          <TagsInput value={d.priority_stats} onChange={(x) => set("priority_stats", x)} placeholder="치명타 확률, 공격력% …" />
        </Field>
        <Field label="정렬">
          <NumberInput value={d.sort_order} onChange={(x) => set("sort_order", x ?? 0)} />
        </Field>
        <Field label="코멘트" className="md:col-span-2">
          <TextInput value={d.comment} onChange={(x) => set("comment", x)} />
        </Field>
        <div className="flex gap-2 md:col-span-2">
          <SubmitButton pending={pending} disabled={!d.equipment_set_id && !d.epiphany_id}>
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
