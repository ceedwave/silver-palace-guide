"use client"

import { Pencil } from "lucide-react"

import { DateTimeInput, Field, MultiPicker, NativeSelect, SwitchField, TextArea, TextInput } from "@/components/admin/fields"
import { DeleteButton, FormSection, SubmitButton } from "@/components/admin/form-parts"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { DataTable, EmptyRow, formatDateTime, Td, Th } from "@/components/admin/page-parts"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import { BANNER_TYPE_LABELS } from "@/lib/constants/admin"
import type { BannerRow, GlossaryTermRow, RedeemCodeRow } from "@/types/database"

import { deleteCodesItem, saveBanner, saveGlossaryTerm, saveRedeemCode } from "./actions"

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => ReturnType<typeof deleteCodesItem> }) {
  return (
    <div className="flex gap-1">
      <Button type="button" size="icon-sm" variant="outline" aria-label="편집" onClick={onEdit}>
        <Pencil />
      </Button>
      <DeleteButton size="icon-sm" action={onDelete} />
    </div>
  )
}

function Footer({ pending, editing, onCancel }: { pending: boolean; editing: boolean; onCancel: () => void }) {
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
// 리딤코드
// -------------------------------------------------------------
type CodeDraft = Omit<RedeemCodeRow, "created_at" | "updated_at">
const EMPTY_CODE: CodeDraft = { id: "", code: "", rewards: "", expires_at: null, is_active: true, source_url: null }

/** now: 서버 렌더 시각(ms) — 렌더 순수성 유지를 위해 props로 받는다 */
export function RedeemCodesEditor({ rows, now }: { rows: RedeemCodeRow[]; now: number }) {
  const [d, set, setAll] = useObjectState<CodeDraft>(EMPTY_CODE)
  const { pending, run, errorOf } = useAdminAction()

  return (
    <div className="flex flex-col gap-4">
      <DataTable>
        <thead>
          <tr>
            <Th>코드</Th>
            <Th>보상</Th>
            <Th>만료</Th>
            <Th>상태</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => {
              const expired = r.expires_at ? new Date(r.expires_at).getTime() < now : false
              return (
                <tr key={r.id}>
                  <Td className="font-mono font-semibold">{r.code}</Td>
                  <Td className="max-w-64 truncate text-xs">{r.rewards}</Td>
                  <Td className="text-xs whitespace-nowrap">{r.expires_at ? formatDateTime(r.expires_at) : "무기한"}</Td>
                  <Td className="text-xs">
                    {expired ? <span className="text-muted-foreground">만료</span> : r.is_active ? <span className="font-semibold text-emerald-600">활성</span> : <span className="text-muted-foreground">비활성</span>}
                  </Td>
                  <Td>
                    <RowActions onEdit={() => setAll({ ...r })} onDelete={() => deleteCodesItem("redeem_codes", r.id)} />
                  </Td>
                </tr>
              )
            })
          ) : (
            <EmptyRow colSpan={5} />
          )}
        </tbody>
      </DataTable>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(() => saveRedeemCode({ ...d, id: d.id || undefined }), { success: "저장했습니다.", onSuccess: () => setAll(EMPTY_CODE) })
        }}
      >
        <FormSection title={d.id ? `코드 수정: ${d.code}` : "리딤코드 추가"}>
          <Field label="코드" required error={errorOf("code")} hint="저장 시 대문자로 정규화">
            <TextInput value={d.code} onChange={(x) => set("code", x.toUpperCase())} className="font-mono" placeholder="SILVERPALACE1214" />
          </Field>
          <Field label="보상" required error={errorOf("rewards")}>
            <TextInput value={d.rewards} onChange={(x) => set("rewards", x)} />
          </Field>
          <Field label="만료 시각" hint="비우면 무기한">
            <DateTimeInput value={d.expires_at} onChange={(x) => set("expires_at", x)} />
          </Field>
          <Field label="출처 URL" error={errorOf("source_url")}>
            <TextInput value={d.source_url} onChange={(x) => set("source_url", x)} placeholder="https://" />
          </Field>
          <SwitchField label="활성" checked={d.is_active} onChange={(x) => set("is_active", x)} />
          <Footer pending={pending} editing={!!d.id} onCancel={() => setAll(EMPTY_CODE)} />
        </FormSection>
      </form>
    </div>
  )
}

// -------------------------------------------------------------
// 픽업 배너
// -------------------------------------------------------------
type Lite = { id: string; name_ko: string; rarity: number }
type BannerDraft = Omit<BannerRow, "created_at" | "starts_at" | "ends_at"> & { starts_at: string | null; ends_at: string | null }
const EMPTY_BANNER: BannerDraft = { id: "", title: "", banner_type: "character", featured_ids: [], banner_image_url: null, starts_at: null, ends_at: null, patch_version: "1.0" }

export function BannersEditor({ rows, characters, motives, now }: { rows: BannerRow[]; characters: Lite[]; motives: Lite[]; now: number }) {
  const [d, set, setAll] = useObjectState<BannerDraft>(EMPTY_BANNER)
  const { pending, run, errorOf } = useAdminAction()
  const nameById = new Map([...characters, ...motives].map((x) => [x.id, x.name_ko]))
  const pool = d.banner_type === "motive" ? motives : characters

  return (
    <div className="flex flex-col gap-4">
      <DataTable>
        <thead>
          <tr>
            <Th>제목</Th>
            <Th>유형</Th>
            <Th>픽업</Th>
            <Th>기간</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => {
              const live = new Date(r.starts_at).getTime() <= now && now < new Date(r.ends_at).getTime()
              return (
                <tr key={r.id}>
                  <Td className="font-medium">
                    {r.title} {live ? <span className="ml-1 rounded bg-emerald-100 px-1.5 text-[11px] text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">진행 중</span> : null}
                  </Td>
                  <Td className="text-xs">{BANNER_TYPE_LABELS.find((t) => t.key === r.banner_type)?.label}</Td>
                  <Td className="text-xs">{r.featured_ids.map((id) => nameById.get(id) ?? "?").join(", ")}</Td>
                  <Td className="text-xs whitespace-nowrap tabular-nums">
                    {formatDateTime(r.starts_at)} ~ {formatDateTime(r.ends_at)}
                  </Td>
                  <Td>
                    <RowActions onEdit={() => setAll({ ...r })} onDelete={() => deleteCodesItem("banners", r.id)} />
                  </Td>
                </tr>
              )
            })
          ) : (
            <EmptyRow colSpan={5} />
          )}
        </tbody>
      </DataTable>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(() => saveBanner({ ...d, id: d.id || undefined }), { success: "저장했습니다.", onSuccess: () => setAll(EMPTY_BANNER) })
        }}
      >
        <FormSection title={d.id ? `배너 수정: ${d.title}` : "픽업 배너 추가"}>
          <Field label="제목" required error={errorOf("title")}>
            <TextInput value={d.title} onChange={(x) => set("title", x)} />
          </Field>
          <Field label="유형">
            <NativeSelect
              value={d.banner_type}
              onChange={(x) => setAll((p) => ({ ...p, banner_type: x as BannerDraft["banner_type"], featured_ids: [] }))}
              options={BANNER_TYPE_LABELS.map((t) => ({ value: t.key, label: t.label }))}
            />
          </Field>
          <Field label="시작" required error={errorOf("starts_at")}>
            <DateTimeInput value={d.starts_at} onChange={(x) => set("starts_at", x)} clearable={false} />
          </Field>
          <Field label="종료" required error={errorOf("ends_at")}>
            <DateTimeInput value={d.ends_at} onChange={(x) => set("ends_at", x)} clearable={false} />
          </Field>
          <Field label={d.banner_type === "motive" ? "픽업 동기 카드" : "픽업 캐릭터"} className="md:col-span-2">
            <MultiPicker options={pool.map((x) => ({ value: x.id, label: `★${x.rarity} ${x.name_ko}` }))} value={d.featured_ids} onChange={(x) => set("featured_ids", x)} />
          </Field>
          <Field label="배너 이미지">
            <ImageUploadField folder="banners" slugHint={d.title || "banner"} value={d.banner_image_url} onChange={(x) => set("banner_image_url", x)} maxSize={1600} />
          </Field>
          <Field label="패치 버전">
            <TextInput value={d.patch_version} onChange={(x) => set("patch_version", x)} />
          </Field>
          <Footer pending={pending} editing={!!d.id} onCancel={() => setAll(EMPTY_BANNER)} />
        </FormSection>
      </form>
    </div>
  )
}

// -------------------------------------------------------------
// 용어사전
// -------------------------------------------------------------
type TermDraft = GlossaryTermRow
const EMPTY_TERM: TermDraft = { id: "", term_ko: "", term_en: null, short_desc: "", detail_desc: null, category: "combat" }
const TERM_CATEGORIES = ["combat", "system", "story", "growth", "etc"]

export function GlossaryEditor({ rows }: { rows: GlossaryTermRow[] }) {
  const [d, set, setAll] = useObjectState<TermDraft>(EMPTY_TERM)
  const { pending, run, errorOf } = useAdminAction()
  const categories = [...new Set([...TERM_CATEGORIES, ...rows.map((r) => r.category)])]

  return (
    <div className="flex flex-col gap-4">
      <DataTable>
        <thead>
          <tr>
            <Th>용어</Th>
            <Th>분류</Th>
            <Th>툴팁 설명</Th>
            <Th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => (
              <tr key={r.id}>
                <Td className="font-medium whitespace-nowrap">
                  {r.term_ko}
                  {r.term_en ? <span className="text-muted-foreground ml-1 text-xs">{r.term_en}</span> : null}
                </Td>
                <Td className="text-xs">{r.category}</Td>
                <Td className="max-w-96 truncate text-xs">{r.short_desc}</Td>
                <Td>
                  <RowActions onEdit={() => setAll({ ...r })} onDelete={() => deleteCodesItem("glossary_terms", r.id)} />
                </Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={4} />
          )}
        </tbody>
      </DataTable>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(() => saveGlossaryTerm({ ...d, id: d.id || undefined }), { success: "저장했습니다.", onSuccess: () => setAll(EMPTY_TERM) })
        }}
      >
        <FormSection title={d.id ? `용어 수정: ${d.term_ko}` : "용어 추가"} description="공개 페이지의 고유 용어 인라인 툴팁에 사용됩니다.">
          <Field label="용어 (한글)" required error={errorOf("term_ko")}>
            <TextInput value={d.term_ko} onChange={(x) => set("term_ko", x)} placeholder="전술 습격" />
          </Field>
          <Field label="영문">
            <TextInput value={d.term_en} onChange={(x) => set("term_en", x)} />
          </Field>
          <Field label="분류">
            <NativeSelect value={d.category} onChange={(x) => set("category", x)} options={categories.map((c) => ({ value: c, label: c }))} />
          </Field>
          <Field label="툴팁 설명 (1~2문장)" required error={errorOf("short_desc")}>
            <TextInput value={d.short_desc} onChange={(x) => set("short_desc", x)} />
          </Field>
          <Field label="상세 설명" className="md:col-span-2">
            <TextArea value={d.detail_desc} onChange={(x) => set("detail_desc", x)} rows={3} />
          </Field>
          <Footer pending={pending} editing={!!d.id} onCancel={() => setAll(EMPTY_TERM)} />
        </FormSection>
      </form>
    </div>
  )
}
