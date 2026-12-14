"use client"

import { useRouter } from "next/navigation"

import {
  Field,
  JsonTextarea,
  NativeSelect,
  parseJsonField,
  stringifyJson,
  TagsInput,
  TextArea,
  TextInput,
} from "@/components/admin/fields"
import { DeleteButton, FormSection, StatusPublishFields, SubmitButton } from "@/components/admin/form-parts"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { COMBAT_ROLES, IDENTITIES, REACTOR_ELEMENTS } from "@/lib/constants/game"
import { toOptions } from "@/lib/constants/admin"
import type { CharacterRow } from "@/types/database"

import { deleteCharacter, saveCharacter } from "./actions"

const TEMPLATES = {
  base_stats: { hp: 0, atk: 0, def: 0, crit_rate: 5, crit_dmg: 50, energy: 100 },
  skills: [{ key: "basic", name: "기본 공격", type: "basic", multipliers: {}, desc: "", priority: 3 }],
  synergy_guide: { trigger_conditions: [], quick_swap_tip: "", reactor_combo: "", execution_tip: "" },
  constellations: [{ rank: 1, name: "", effect: "", value_rating: "B", comment: "" }],
}

type Values = Omit<CharacterRow, "created_at" | "updated_at" | "base_stats" | "skills" | "synergy_guide" | "constellations"> & {
  base_stats: string
  skills: string
  synergy_guide: string
  constellations: string
}

const EMPTY: Values = {
  id: "",
  slug: "",
  name_ko: "",
  name_en: null,
  aliases: [],
  rarity: 5,
  element: "fulmen",
  role: "dps",
  combat_style: null,
  identity: "hero",
  avatar_url: null,
  splash_url: null,
  summary: null,
  base_stats: stringifyJson({}),
  skills: stringifyJson([]),
  synergy_guide: stringifyJson({}),
  constellations: stringifyJson([]),
  pull_priority_tip: null,
  status: "draft",
  publish_at: null,
  patch_version: "1.0",
  external_key: null,
  source_hash: null,
}

export function CharacterForm({ initial }: { initial?: CharacterRow }) {
  const router = useRouter()
  const [v, set, setAll] = useObjectState<Values>(
    initial
      ? {
          ...initial,
          base_stats: stringifyJson(initial.base_stats),
          skills: stringifyJson(initial.skills),
          synergy_guide: stringifyJson(initial.synergy_guide),
          constellations: stringifyJson(initial.constellations),
        }
      : EMPTY,
  )
  const { pending, run, errorOf } = useAdminAction()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(
      async () => {
        const payload = {
          ...v,
          id: v.id || undefined,
          base_stats: parseJsonField("기본 스탯", v.base_stats, {}),
          skills: parseJsonField("스킬", v.skills, []),
          synergy_guide: parseJsonField("시너지 가이드", v.synergy_guide, {}),
          constellations: parseJsonField("돌파", v.constellations, []),
        }
        return saveCharacter(payload)
      },
      {
        success: "저장했습니다.",
        onSuccess: (r) => {
          if (!v.id && r.id) router.push(`/admin/characters/${r.id}`)
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormSection title="기본 정보">
        <Field label="이름(한글)" required error={errorOf("name_ko")}>
          <TextInput value={v.name_ko} onChange={(x) => set("name_ko", x)} />
        </Field>
        <Field label="slug" required error={errorOf("slug")} hint="URL 경로 (영문 소문자·숫자·-·_)">
          <TextInput value={v.slug} onChange={(x) => set("slug", x.toLowerCase())} placeholder="cinderella" />
        </Field>
        <Field label="영문명">
          <TextInput value={v.name_en} onChange={(x) => set("name_en", x)} />
        </Field>
        <Field label="별칭 (aliases)" hint="영문명·CBT명·커뮤니티 줄임말">
          <TagsInput value={v.aliases} onChange={(x) => set("aliases", x)} />
        </Field>
        <Field label="등급">
          <NativeSelect value={String(v.rarity)} onChange={(x) => set("rarity", Number(x))} options={[{ value: "5", label: "★5" }, { value: "4", label: "★4" }]} />
        </Field>
        <Field label="리액터 속성">
          <NativeSelect value={v.element} onChange={(x) => set("element", x as Values["element"])} options={toOptions(REACTOR_ELEMENTS)} />
        </Field>
        <Field label="역할군">
          <NativeSelect value={v.role} onChange={(x) => set("role", x as Values["role"])} options={toOptions(COMBAT_ROLES)} />
        </Field>
        <Field label="신분" hint="동기 카드 고유 패시브 매칭 기준">
          <NativeSelect value={v.identity} onChange={(x) => set("identity", x as Values["identity"])} options={toOptions(IDENTITIES)} />
        </Field>
        <Field label="세부 전투 스타일">
          <TextInput value={v.combat_style} onChange={(x) => set("combat_style", x)} placeholder="격파 제압" />
        </Field>
        <Field label="뽑기 우선순위 팁">
          <TextInput value={v.pull_priority_tip} onChange={(x) => set("pull_priority_tip", x)} placeholder="명함+전무 > 1돌+대체무기" />
        </Field>
        <Field label="한 줄 요약" className="md:col-span-2">
          <TextArea value={v.summary} onChange={(x) => set("summary", x)} rows={2} />
        </Field>
      </FormSection>

      <FormSection title="이미지">
        <Field label="아바타">
          <ImageUploadField folder="characters" slugHint={`${v.slug}-avatar`} value={v.avatar_url} onChange={(x) => set("avatar_url", x)} maxSize={256} />
        </Field>
        <Field label="스플래시">
          <ImageUploadField folder="characters" slugHint={`${v.slug}-splash`} value={v.splash_url} onChange={(x) => set("splash_url", x)} maxSize={1600} />
        </Field>
      </FormSection>

      <FormSection title="스탯 · 스킬 · 시너지 (JSON)" description="'템플릿 넣기'로 기본 구조를 채운 뒤 수정하세요. 저장 시 스키마 검증됩니다.">
        <Field label="기본 스탯 (base_stats)" error={errorOf("base_stats")}>
          <JsonTextarea value={v.base_stats} onChange={(x) => set("base_stats", x)} template={TEMPLATES.base_stats} />
        </Field>
        <Field label="시너지 가이드 (synergy_guide)" error={errorOf("synergy_guide")}>
          <JsonTextarea value={v.synergy_guide} onChange={(x) => set("synergy_guide", x)} template={TEMPLATES.synergy_guide} />
        </Field>
        <Field label="스킬 (skills)" error={errorOf("skills")}>
          <JsonTextarea value={v.skills} onChange={(x) => set("skills", x)} rows={12} template={TEMPLATES.skills} />
        </Field>
        <Field label="돌파 (constellations, rank 1~6)" error={errorOf("constellations")}>
          <JsonTextarea value={v.constellations} onChange={(x) => set("constellations", x)} rows={12} template={TEMPLATES.constellations} />
        </Field>
      </FormSection>

      <FormSection title="공개 · 버전">
        <StatusPublishFields
          status={v.status}
          publishAt={v.publish_at}
          patchVersion={v.patch_version}
          onChange={(patch) => setAll((prev) => ({ ...prev, ...patch }))}
        />
        <Field label="external_key" hint="외부 데이터셋 Upsert 매핑 키">
          <TextInput value={v.external_key} onChange={(x) => set("external_key", x)} />
        </Field>
      </FormSection>

      <div className="flex items-center gap-2">
        <SubmitButton pending={pending} />
        {v.id ? (
          <div className="ml-auto">
            <DeleteButton
              action={() => deleteCharacter(v.id)}
              redirectTo="/admin/characters"
              description="캐릭터와 연결된 추천·재화 매핑, 유저 보유 기록이 함께 삭제됩니다."
            />
          </div>
        ) : null}
      </div>
    </form>
  )
}
