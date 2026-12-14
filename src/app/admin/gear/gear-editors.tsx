"use client"

import { Pencil } from "lucide-react"

import { Field, JsonTextarea, NativeSelect, NumberInput, parseJsonField, stringifyJson, TagsInput, TextArea, TextInput } from "@/components/admin/fields"
import { DeleteButton, FormSection, StatusPublishFields, SubmitButton } from "@/components/admin/form-parts"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { DataTable, EmptyRow, Td, Th } from "@/components/admin/page-parts"
import { StatusBadge } from "@/components/admin/status-badge"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { ElementBadge } from "@/components/element-badge"
import { Button } from "@/components/ui/button"
import { toOptions } from "@/lib/constants/admin"
import { REACTOR_ELEMENTS } from "@/lib/constants/game"
import type { CatalystRow, EpiphanyRow, EquipmentSetRow } from "@/types/database"

import { deleteGear, saveCatalyst, saveEpiphany, saveEquipmentSet } from "./actions"

function EditActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => ReturnType<typeof deleteGear> }) {
  return (
    <div className="flex gap-1">
      <Button type="button" size="icon-sm" variant="outline" aria-label="편집" onClick={onEdit}>
        <Pencil />
      </Button>
      <DeleteButton size="icon-sm" action={onDelete} />
    </div>
  )
}

function FormFooter({ pending, editing, onCancel }: { pending: boolean; editing: boolean; onCancel: () => void }) {
  return (
    <div className="flex gap-2 md:col-span-2">
      <SubmitButton pending={pending}>{editing ? "수정 저장" : "추가"}</SubmitButton>
      {editing ? (
        <Button type="button" variant="ghost" onClick={onCancel}>
          취소
        </Button>
      ) : null}
    </div>
  )
}

// -------------------------------------------------------------
// 4세트 장비
// -------------------------------------------------------------
type SetDraft = Omit<EquipmentSetRow, "created_at" | "updated_at" | "fixed_stats_info"> & { fixed_stats_info: string }
const EMPTY_SET: SetDraft = {
  id: "",
  slug: "",
  name_ko: "",
  icon_url: null,
  set_bonus_2pc: null,
  set_bonus_4pc: "",
  fixed_stats_info: stringifyJson({}),
  farm_location: null,
  status: "published",
  external_key: null,
}

export function EquipmentSetsEditor({ rows }: { rows: EquipmentSetRow[] }) {
  const [d, set, setAll] = useObjectState<SetDraft>(EMPTY_SET)
  const { pending, run, errorOf } = useAdminAction()
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    run(async () => saveEquipmentSet({ ...d, id: d.id || undefined, fixed_stats_info: parseJsonField("고정 주옵션", d.fixed_stats_info, {}) }), {
      success: "저장했습니다.",
      onSuccess: () => setAll(EMPTY_SET),
    })
  }
  return (
    <div className="flex flex-col gap-4">
      <DataTable>
        <thead>
          <tr>
            <Th>이름</Th>
            <Th>2세트</Th>
            <Th>4세트</Th>
            <Th>파밍처</Th>
            <Th>상태</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => (
              <tr key={r.id}>
                <Td className="font-medium">
                  {r.name_ko}
                  <div className="text-muted-foreground font-mono text-xs">{r.slug}</div>
                </Td>
                <Td className="max-w-48 truncate text-xs">{r.set_bonus_2pc}</Td>
                <Td className="max-w-64 truncate text-xs">{r.set_bonus_4pc}</Td>
                <Td className="text-xs">{r.farm_location}</Td>
                <Td>
                  <StatusBadge status={r.status} />
                </Td>
                <Td>
                  <EditActions onEdit={() => setAll({ ...r, fixed_stats_info: stringifyJson(r.fixed_stats_info) })} onDelete={() => deleteGear("equipment_sets", r.id)} />
                </Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={6} />
          )}
        </tbody>
      </DataTable>
      <form onSubmit={submit}>
        <FormSection title={d.id ? `장비 세트 수정: ${d.name_ko}` : "장비 세트 추가"}>
          <Field label="이름" required error={errorOf("name_ko")}>
            <TextInput value={d.name_ko} onChange={(x) => set("name_ko", x)} />
          </Field>
          <Field label="slug" required error={errorOf("slug")}>
            <TextInput value={d.slug} onChange={(x) => set("slug", x.toLowerCase())} />
          </Field>
          <Field label="2세트 효과">
            <TextArea value={d.set_bonus_2pc} onChange={(x) => set("set_bonus_2pc", x)} rows={2} />
          </Field>
          <Field label="4세트 효과" required error={errorOf("set_bonus_4pc")}>
            <TextArea value={d.set_bonus_4pc} onChange={(x) => set("set_bonus_4pc", x)} rows={2} />
          </Field>
          <Field label="파밍처">
            <TextInput value={d.farm_location} onChange={(x) => set("farm_location", x)} />
          </Field>
          <Field label="아이콘">
            <ImageUploadField folder="gear" slugHint={d.slug} value={d.icon_url} onChange={(x) => set("icon_url", x)} maxSize={256} />
          </Field>
          <Field label="부위별 고정 주옵션 (JSON)" error={errorOf("fixed_stats_info")}>
            <JsonTextarea value={d.fixed_stats_info} onChange={(x) => set("fixed_stats_info", x)} rows={4} template={{ head: "HP", hand: "ATK", body: "", feet: "" }} />
          </Field>
          <StatusPublishFields status={d.status} showSchedule={false} onChange={(p) => p.status && set("status", p.status)} />
          <FormFooter pending={pending} editing={!!d.id} onCancel={() => setAll(EMPTY_SET)} />
        </FormSection>
      </form>
    </div>
  )
}

// -------------------------------------------------------------
// 계시
// -------------------------------------------------------------
type EpiDraft = Omit<EpiphanyRow, "created_at" | "updated_at">
const EMPTY_EPI: EpiDraft = { id: "", slug: "", name_ko: "", icon_url: null, unique_passive: "", recommended_subs: [], obtain_source: null, status: "published", external_key: null }

export function EpiphaniesEditor({ rows }: { rows: EpiphanyRow[] }) {
  const [d, set, setAll] = useObjectState<EpiDraft>(EMPTY_EPI)
  const { pending, run, errorOf } = useAdminAction()
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    run(() => saveEpiphany({ ...d, id: d.id || undefined }), { success: "저장했습니다.", onSuccess: () => setAll(EMPTY_EPI) })
  }
  return (
    <div className="flex flex-col gap-4">
      <DataTable>
        <thead>
          <tr>
            <Th>이름</Th>
            <Th>고유 패시브</Th>
            <Th>추천 추가옵션</Th>
            <Th>상태</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => (
              <tr key={r.id}>
                <Td className="font-medium">
                  {r.name_ko}
                  <div className="text-muted-foreground font-mono text-xs">{r.slug}</div>
                </Td>
                <Td className="max-w-64 truncate text-xs">{r.unique_passive}</Td>
                <Td className="text-xs">{r.recommended_subs.join(", ")}</Td>
                <Td>
                  <StatusBadge status={r.status} />
                </Td>
                <Td>
                  <EditActions onEdit={() => setAll({ ...r })} onDelete={() => deleteGear("epiphanies", r.id)} />
                </Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={5} />
          )}
        </tbody>
      </DataTable>
      <form onSubmit={submit}>
        <FormSection title={d.id ? `계시 수정: ${d.name_ko}` : "계시 추가"}>
          <Field label="이름" required error={errorOf("name_ko")}>
            <TextInput value={d.name_ko} onChange={(x) => set("name_ko", x)} />
          </Field>
          <Field label="slug" required error={errorOf("slug")}>
            <TextInput value={d.slug} onChange={(x) => set("slug", x.toLowerCase())} />
          </Field>
          <Field label="고유 패시브" required className="md:col-span-2" error={errorOf("unique_passive")}>
            <TextArea value={d.unique_passive} onChange={(x) => set("unique_passive", x)} rows={3} />
          </Field>
          <Field label="추천 추가 옵션 (4종)">
            <TagsInput value={d.recommended_subs} onChange={(x) => set("recommended_subs", x)} />
          </Field>
          <Field label="획득처">
            <TextInput value={d.obtain_source} onChange={(x) => set("obtain_source", x)} />
          </Field>
          <Field label="아이콘">
            <ImageUploadField folder="gear" slugHint={d.slug} value={d.icon_url} onChange={(x) => set("icon_url", x)} maxSize={256} />
          </Field>
          <StatusPublishFields status={d.status} showSchedule={false} onChange={(p) => p.status && set("status", p.status)} />
          <FormFooter pending={pending} editing={!!d.id} onCancel={() => setAll(EMPTY_EPI)} />
        </FormSection>
      </form>
    </div>
  )
}

// -------------------------------------------------------------
// 촉매
// -------------------------------------------------------------
type CatDraft = Omit<CatalystRow, "created_at" | "updated_at">
const EMPTY_CAT: CatDraft = { id: "", slug: "", name_ko: "", aliases: [], icon_url: null, cost: 2, element: null, synergy_tags: [], effect_desc: "", status: "published", external_key: null }

export function CatalystsEditor({ rows }: { rows: CatalystRow[] }) {
  const [d, set, setAll] = useObjectState<CatDraft>(EMPTY_CAT)
  const { pending, run, errorOf } = useAdminAction()
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    run(() => saveCatalyst({ ...d, id: d.id || undefined }), { success: "저장했습니다.", onSuccess: () => setAll(EMPTY_CAT) })
  }
  return (
    <div className="flex flex-col gap-4">
      <DataTable>
        <thead>
          <tr>
            <Th>이름</Th>
            <Th className="text-right">코스트</Th>
            <Th>속성</Th>
            <Th>시너지</Th>
            <Th>효과</Th>
            <Th>상태</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => (
              <tr key={r.id}>
                <Td className="font-medium">
                  {r.name_ko}
                  <div className="text-muted-foreground font-mono text-xs">{r.slug}</div>
                </Td>
                <Td className="text-right font-semibold tabular-nums">{r.cost}</Td>
                <Td>{r.element ? <ElementBadge element={r.element} /> : <span className="text-muted-foreground text-xs">공용</span>}</Td>
                <Td className="text-xs">{r.synergy_tags.join(", ")}</Td>
                <Td className="max-w-64 truncate text-xs">{r.effect_desc}</Td>
                <Td>
                  <StatusBadge status={r.status} />
                </Td>
                <Td>
                  <EditActions onEdit={() => setAll({ ...r })} onDelete={() => deleteGear("catalysts", r.id)} />
                </Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={7} />
          )}
        </tbody>
      </DataTable>
      <form onSubmit={submit}>
        <FormSection title={d.id ? `촉매 수정: ${d.name_ko}` : "촉매 추가"}>
          <Field label="이름" required error={errorOf("name_ko")}>
            <TextInput value={d.name_ko} onChange={(x) => set("name_ko", x)} />
          </Field>
          <Field label="slug" required error={errorOf("slug")}>
            <TextInput value={d.slug} onChange={(x) => set("slug", x.toLowerCase())} />
          </Field>
          <Field label="코스트 (1~6)" required error={errorOf("cost")}>
            <NumberInput value={d.cost} min={1} max={6} onChange={(x) => set("cost", x ?? 1)} />
          </Field>
          <Field label="속성 특화">
            <NativeSelect value={d.element} onChange={(x) => set("element", (x || null) as CatDraft["element"])} placeholder="공용 (속성 무관)" options={toOptions(REACTOR_ELEMENTS)} />
          </Field>
          <Field label="시너지 태그">
            <TagsInput value={d.synergy_tags} onChange={(x) => set("synergy_tags", x)} placeholder="출혈, 트라우마, 그로기" />
          </Field>
          <Field label="별칭">
            <TagsInput value={d.aliases} onChange={(x) => set("aliases", x)} />
          </Field>
          <Field label="효과 설명" required className="md:col-span-2" error={errorOf("effect_desc")}>
            <TextArea value={d.effect_desc} onChange={(x) => set("effect_desc", x)} rows={3} />
          </Field>
          <Field label="아이콘">
            <ImageUploadField folder="catalysts" slugHint={d.slug} value={d.icon_url} onChange={(x) => set("icon_url", x)} maxSize={256} />
          </Field>
          <StatusPublishFields status={d.status} showSchedule={false} onChange={(p) => p.status && set("status", p.status)} />
          <FormFooter pending={pending} editing={!!d.id} onCancel={() => setAll(EMPTY_CAT)} />
        </FormSection>
      </form>
    </div>
  )
}
