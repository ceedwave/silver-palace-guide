"use client"

import { Pencil } from "lucide-react"

import { Field, NativeSelect, NumberInput, TextInput } from "@/components/admin/fields"
import { DeleteButton, SubmitButton } from "@/components/admin/form-parts"
import { DataTable, EmptyRow, Td, Th } from "@/components/admin/page-parts"
import { IdentityMismatchBadge } from "@/components/admin/status-badge"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import { MOTIVE_REC_TIERS } from "@/lib/constants/admin"
import { IDENTITIES } from "@/lib/constants/game"
import type { CharacterMotiveRecRow, IdentityType, MotiveRow } from "@/types/database"

import { deleteMotiveRec, saveMotiveRec } from "../actions"

type MotiveLite = Pick<MotiveRow, "id" | "name_ko" | "identity" | "rarity" | "is_signature">
type Draft = Omit<CharacterMotiveRecRow, "id" | "character_id"> & { id: string }

const identityLabel = (k: IdentityType) => IDENTITIES.find((i) => i.key === k)?.label ?? k
const EMPTY: Draft = { id: "", motive_id: "", rec_tier: "best_alt", efficiency_pct: 100, refinement_note: null, comment: null, sort_order: 0 }

export function MotiveRecsEditor({
  characterId,
  characterIdentity,
  recs,
  motives,
}: {
  characterId: string
  characterIdentity: IdentityType
  recs: CharacterMotiveRecRow[]
  motives: MotiveLite[]
}) {
  const [d, set, setAll] = useObjectState<Draft>(EMPTY)
  const { pending, run } = useAdminAction()
  const motiveById = new Map(motives.map((m) => [m.id, m]))
  const selected = motiveById.get(d.motive_id)
  const mismatch = selected && selected.identity !== characterIdentity

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(() => saveMotiveRec({ ...d, id: d.id || undefined, character_id: characterId }), {
      success: d.id ? "추천을 수정했습니다." : "추천을 추가했습니다.",
      onSuccess: () => setAll(EMPTY),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        캐릭터 신분: <b className="text-foreground">{identityLabel(characterIdentity)}</b> — 같은 신분의 동기 카드만 고유 패시브가 발동합니다.
      </p>
      <DataTable>
        <thead>
          <tr>
            <Th>동기 카드</Th>
            <Th>티어</Th>
            <Th>효율</Th>
            <Th>신분</Th>
            <Th>메모</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {recs.length ? (
            recs.map((r) => {
              const m = motiveById.get(r.motive_id)
              return (
                <tr key={r.id}>
                  <Td className="font-medium">{m ? `★${m.rarity} ${m.name_ko}` : r.motive_id.slice(0, 8)}</Td>
                  <Td>{MOTIVE_REC_TIERS.find((t) => t.key === r.rec_tier)?.label}</Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <div className="bg-muted h-1.5 w-20 overflow-hidden rounded-full">
                        <div className="bg-primary h-full" style={{ width: `${Math.min(100, Number(r.efficiency_pct))}%` }} />
                      </div>
                      <span className="tabular-nums">{Number(r.efficiency_pct).toFixed(1)}%</span>
                    </div>
                  </Td>
                  <Td>{m && m.identity !== characterIdentity ? <IdentityMismatchBadge /> : <span className="text-xs text-emerald-600">✓ 일치</span>}</Td>
                  <Td className="text-muted-foreground max-w-48 truncate text-xs">{[r.refinement_note, r.comment].filter(Boolean).join(" · ")}</Td>
                  <Td>
                    <div className="flex gap-1">
                      <Button type="button" size="icon-sm" variant="outline" aria-label="편집" onClick={() => setAll({ ...r })}>
                        <Pencil />
                      </Button>
                      <DeleteButton size="icon-sm" action={() => deleteMotiveRec(r.id, characterId)} />
                    </div>
                  </Td>
                </tr>
              )
            })
          ) : (
            <EmptyRow colSpan={6}>등록된 동기 카드 추천이 없습니다.</EmptyRow>
          )}
        </tbody>
      </DataTable>

      <form onSubmit={submit} className="bg-card grid gap-3 rounded-xl border p-4 md:grid-cols-3">
        <h3 className="text-sm font-semibold md:col-span-3">{d.id ? "추천 수정" : "추천 추가"}</h3>
        <Field label="동기 카드" required className="md:col-span-2">
          <NativeSelect
            value={d.motive_id}
            onChange={(x) => set("motive_id", x)}
            placeholder="선택"
            options={motives.map((m) => ({
              value: m.id,
              label: `★${m.rarity} ${m.name_ko} · ${identityLabel(m.identity)}${m.is_signature ? " · 전무" : ""}${m.identity !== characterIdentity ? " ⚠" : ""}`,
            }))}
          />
        </Field>
        <div className="flex items-end">{mismatch ? <IdentityMismatchBadge /> : null}</div>
        <Field label="추천 티어">
          <NativeSelect value={d.rec_tier} onChange={(x) => set("rec_tier", x as Draft["rec_tier"])} options={MOTIVE_REC_TIERS.map((t) => ({ value: t.key, label: t.label }))} />
        </Field>
        <Field label="상대 효율 (%)" hint="전무 = 100.0">
          <NumberInput value={d.efficiency_pct} step={0.1} onChange={(x) => set("efficiency_pct", x ?? 0)} />
        </Field>
        <Field label="정렬">
          <NumberInput value={d.sort_order} onChange={(x) => set("sort_order", x ?? 0)} />
        </Field>
        <Field label="재련 기준">
          <TextInput value={d.refinement_note} onChange={(x) => set("refinement_note", x)} placeholder="5재련 기준" />
        </Field>
        <Field label="코멘트" className="md:col-span-2">
          <TextInput value={d.comment} onChange={(x) => set("comment", x)} />
        </Field>
        <div className="flex gap-2 md:col-span-3">
          <SubmitButton pending={pending} disabled={!d.motive_id}>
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
