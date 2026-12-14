"use client"

import { useRouter } from "next/navigation"

import { Field, JsonTextarea, NativeSelect, parseJsonField, stringifyJson, SwitchField, TagsInput, TextArea, TextInput } from "@/components/admin/fields"
import { DeleteButton, FormSection, StatusPublishFields, SubmitButton } from "@/components/admin/form-parts"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { toOptions } from "@/lib/constants/admin"
import { IDENTITIES } from "@/lib/constants/game"
import type { MotiveRow } from "@/types/database"

import { deleteMotive, saveMotive } from "./actions"

type Values = Omit<MotiveRow, "created_at" | "updated_at" | "base_stats"> & { base_stats: string }

const EMPTY: Values = {
  id: "",
  slug: "",
  name_ko: "",
  name_en: null,
  aliases: [],
  rarity: 5,
  identity: "hero",
  is_signature: false,
  icon_url: null,
  base_stats: stringifyJson({}),
  passive_name: null,
  passive_desc: null,
  obtain_source: null,
  status: "draft",
  publish_at: null,
  patch_version: "1.0",
  external_key: null,
  source_hash: null,
}

export function MotiveForm({ initial }: { initial?: MotiveRow }) {
  const router = useRouter()
  const [v, set, setAll] = useObjectState<Values>(initial ? { ...initial, base_stats: stringifyJson(initial.base_stats) } : EMPTY)
  const { pending, run, errorOf } = useAdminAction()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(async () => saveMotive({ ...v, id: v.id || undefined, base_stats: parseJsonField("기본 스탯", v.base_stats, {}) }), {
      success: "저장했습니다.",
      onSuccess: (r) => {
        if (!v.id && r.id) router.push(`/admin/motives/${r.id}`)
      },
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormSection title="기본 정보">
        <Field label="이름(한글)" required error={errorOf("name_ko")}>
          <TextInput value={v.name_ko} onChange={(x) => set("name_ko", x)} />
        </Field>
        <Field label="slug" required error={errorOf("slug")}>
          <TextInput value={v.slug} onChange={(x) => set("slug", x.toLowerCase())} />
        </Field>
        <Field label="영문명">
          <TextInput value={v.name_en} onChange={(x) => set("name_en", x)} />
        </Field>
        <Field label="별칭">
          <TagsInput value={v.aliases} onChange={(x) => set("aliases", x)} />
        </Field>
        <Field label="등급">
          <NativeSelect value={String(v.rarity)} onChange={(x) => set("rarity", Number(x))} options={[5, 4, 3].map((n) => ({ value: String(n), label: `★${n}` }))} />
        </Field>
        <Field label="신분" hint="같은 신분 캐릭터만 고유 패시브 발동">
          <NativeSelect value={v.identity} onChange={(x) => set("identity", x as Values["identity"])} options={toOptions(IDENTITIES)} />
        </Field>
        <Field label="획득처">
          <TextInput value={v.obtain_source} onChange={(x) => set("obtain_source", x)} placeholder="독백(가챠) / 이벤트 / 상점" />
        </Field>
        <SwitchField label="전용 무기(전무)" checked={v.is_signature} onChange={(x) => set("is_signature", x)} />
        <Field label="아이콘">
          <ImageUploadField folder="motives" slugHint={v.slug} value={v.icon_url} onChange={(x) => set("icon_url", x)} maxSize={512} />
        </Field>
      </FormSection>
      <FormSection title="스탯 · 패시브">
        <Field label="패시브 이름">
          <TextInput value={v.passive_name} onChange={(x) => set("passive_name", x)} />
        </Field>
        <Field label="기본 스탯 (JSON)" error={errorOf("base_stats")}>
          <JsonTextarea value={v.base_stats} onChange={(x) => set("base_stats", x)} rows={5} template={{ atk: 0, hp: 0, sub_stat_type: "crit_rate", sub_stat_val: 0 }} />
        </Field>
        <Field label="패시브 설명" className="md:col-span-2">
          <TextArea value={v.passive_desc} onChange={(x) => set("passive_desc", x)} rows={4} />
        </Field>
      </FormSection>
      <FormSection title="공개 · 버전">
        <StatusPublishFields status={v.status} publishAt={v.publish_at} patchVersion={v.patch_version} onChange={(p) => setAll((prev) => ({ ...prev, ...p }))} />
        <Field label="external_key">
          <TextInput value={v.external_key} onChange={(x) => set("external_key", x)} />
        </Field>
      </FormSection>
      <div className="flex items-center gap-2">
        <SubmitButton pending={pending} />
        {v.id ? (
          <div className="ml-auto">
            <DeleteButton action={() => deleteMotive(v.id)} redirectTo="/admin/motives" description="이 카드를 참조하는 캐릭터 추천도 함께 삭제됩니다." />
          </div>
        ) : null}
      </div>
    </form>
  )
}
