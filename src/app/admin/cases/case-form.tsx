"use client"

import { useRouter } from "next/navigation"

import { Field, NativeSelect, NumberInput, SwitchField, TextArea, TextInput } from "@/components/admin/fields"
import { DeleteButton, FormSection, StatusPublishFields, SubmitButton } from "@/components/admin/form-parts"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { STORY_CASE_TYPES, toOptions } from "@/lib/constants/admin"
import type { StoryCaseRow } from "@/types/database"

import { deleteCase, saveCase } from "./actions"

type Values = Omit<StoryCaseRow, "created_at" | "updated_at">
const EMPTY: Values = {
  id: "",
  slug: "",
  chapter_code: "",
  title: "",
  case_type: "main",
  summary: null,
  cover_image_url: null,
  default_spoiler: true,
  sort_order: 0,
  status: "draft",
  publish_at: null,
  patch_version: "1.0",
  external_key: null,
  source_hash: null,
}

export function CaseForm({ initial }: { initial?: StoryCaseRow }) {
  const router = useRouter()
  const [v, set, setAll] = useObjectState<Values>(initial ?? EMPTY)
  const { pending, run, errorOf } = useAdminAction()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(() => saveCase({ ...v, id: v.id || undefined }), {
      success: "저장했습니다.",
      onSuccess: (r) => {
        if (!v.id && r.id) router.push(`/admin/cases/${r.id}`)
      },
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormSection title="사건 정보">
        <Field label="제목" required error={errorOf("title")}>
          <TextInput value={v.title} onChange={(x) => set("title", x)} />
        </Field>
        <Field label="slug" required error={errorOf("slug")}>
          <TextInput value={v.slug} onChange={(x) => set("slug", x.toLowerCase())} placeholder="ch1-cinderella-ball" />
        </Field>
        <Field label="챕터 코드" required error={errorOf("chapter_code")}>
          <TextInput value={v.chapter_code} onChange={(x) => set("chapter_code", x)} placeholder="Main 1-1" />
        </Field>
        <Field label="분류">
          <NativeSelect value={v.case_type} onChange={(x) => set("case_type", x as Values["case_type"])} options={toOptions(STORY_CASE_TYPES)} />
        </Field>
        <Field label="정렬 순서">
          <NumberInput value={v.sort_order} onChange={(x) => set("sort_order", x ?? 0)} />
        </Field>
        <SwitchField label="기본 스포일러 가림" checked={v.default_spoiler} onChange={(x) => set("default_spoiler", x)} hint="공개 페이지에서 미도달 노드를 블러 처리" />
        <Field label="도입 요약 (스포일러 없이)" className="md:col-span-2">
          <TextArea value={v.summary} onChange={(x) => set("summary", x)} rows={3} />
        </Field>
        <Field label="커버 이미지">
          <ImageUploadField folder="cases" slugHint={v.slug} value={v.cover_image_url} onChange={(x) => set("cover_image_url", x)} maxSize={1600} />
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
            <DeleteButton action={() => deleteCase(v.id)} redirectTo="/admin/cases" description="사건의 모든 분기 노드·단서와 유저 진행 기록이 함께 삭제됩니다." />
          </div>
        ) : null}
      </div>
    </form>
  )
}
