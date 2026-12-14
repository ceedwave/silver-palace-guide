"use client"

import { useRouter } from "next/navigation"

import { Field, NativeSelect, NumberInput, TagsInput, TextInput } from "@/components/admin/fields"
import { DeleteButton, FormSection, SubmitButton } from "@/components/admin/form-parts"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { MATERIAL_CATEGORY_LABELS, WEEKDAYS } from "@/lib/constants/admin"
import { cn } from "@/lib/utils"
import type { MaterialRow } from "@/types/database"

import { deleteMaterial, saveMaterial } from "./actions"

type Values = Omit<MaterialRow, "created_at" | "updated_at">

const EMPTY: Values = {
  id: "",
  slug: "",
  name_ko: "",
  aliases: [],
  category: "ascension",
  rarity: 3,
  icon_url: null,
  farm_location: null,
  stamina_cost: null,
  avg_drop_per_run: null,
  open_days: null,
  external_key: null,
}

export function MaterialForm({ initial }: { initial?: MaterialRow }) {
  const router = useRouter()
  const [v, set] = useObjectState<Values>(initial ? { ...initial, avg_drop_per_run: initial.avg_drop_per_run === null ? null : Number(initial.avg_drop_per_run) } : EMPTY)
  const { pending, run, errorOf } = useAdminAction()
  const days = new Set(v.open_days ?? [])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(() => saveMaterial({ ...v, id: v.id || undefined }), {
      success: "저장했습니다.",
      onSuccess: (r) => {
        if (!v.id && r.id) router.push(`/admin/materials/${r.id}`)
      },
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormSection title="육성 재화">
        <Field label="이름" required error={errorOf("name_ko")}>
          <TextInput value={v.name_ko} onChange={(x) => set("name_ko", x)} />
        </Field>
        <Field label="slug" required error={errorOf("slug")}>
          <TextInput value={v.slug} onChange={(x) => set("slug", x.toLowerCase())} />
        </Field>
        <Field label="카테고리">
          <NativeSelect value={v.category} onChange={(x) => set("category", x)} options={MATERIAL_CATEGORY_LABELS.map((c) => ({ value: c.key, label: c.label }))} />
        </Field>
        <Field label="등급">
          <NativeSelect value={String(v.rarity)} onChange={(x) => set("rarity", Number(x))} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `★${n}` }))} />
        </Field>
        <Field label="별칭">
          <TagsInput value={v.aliases} onChange={(x) => set("aliases", x)} />
        </Field>
        <Field label="아이콘">
          <ImageUploadField folder="materials" slugHint={v.slug} value={v.icon_url} onChange={(x) => set("icon_url", x)} maxSize={256} />
        </Field>
      </FormSection>
      <FormSection title="파밍 정보" description="활력 계산기에서 사용됩니다.">
        <Field label="파밍 던전 / 보스">
          <TextInput value={v.farm_location} onChange={(x) => set("farm_location", x)} />
        </Field>
        <Field label="1회 활력 소모">
          <NumberInput value={v.stamina_cost} min={0} onChange={(x) => set("stamina_cost", x)} />
        </Field>
        <Field label="평균 드랍 수량 / 회">
          <NumberInput value={v.avg_drop_per_run} min={0} step={0.01} onChange={(x) => set("avg_drop_per_run", x)} />
        </Field>
        <Field label="오픈 요일" hint="선택하지 않으면 상시 오픈">
          <div className="flex gap-1">
            {WEEKDAYS.map((d) => (
              <button
                key={d.key}
                type="button"
                className={cn("size-8 rounded-lg border text-sm", days.has(d.key) ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted")}
                onClick={() => {
                  const next = new Set(days)
                  if (next.has(d.key)) next.delete(d.key)
                  else next.add(d.key)
                  set("open_days", next.size ? [...next].sort() : null)
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="external_key">
          <TextInput value={v.external_key} onChange={(x) => set("external_key", x)} />
        </Field>
      </FormSection>
      <div className="flex items-center gap-2">
        <SubmitButton pending={pending} />
        {v.id ? (
          <div className="ml-auto">
            <DeleteButton action={() => deleteMaterial(v.id)} redirectTo="/admin/materials" description="캐릭터 재화 매핑과 유저 보유량 기록도 함께 삭제됩니다." />
          </div>
        ) : null}
      </div>
    </form>
  )
}
