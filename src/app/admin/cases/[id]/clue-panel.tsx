"use client"

import { Pencil, Plus } from "lucide-react"
import { useState } from "react"

import { Field, MultiPicker, NativeSelect, NumberInput, SwitchField, TextArea, TextInput } from "@/components/admin/fields"
import { DeleteButton, SubmitButton } from "@/components/admin/form-parts"
import { ImageUploadField } from "@/components/admin/image-upload-field"
import { useAdminAction } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CLUE_TYPES, toOptions } from "@/lib/constants/admin"
import type { StoryClueRow, StoryNodeRow } from "@/types/database"

import { deleteClue, saveClue } from "../actions"

type Draft = Omit<StoryClueRow, "created_at" | "updated_at" | "case_id">
const emptyDraft = (sort: number): Draft => ({
  id: "",
  title: "",
  clue_type: "evidence",
  location_hint: null,
  description: "",
  linked_node_ids: [],
  icon_url: null,
  is_spoiler: false,
  sort_order: sort,
})

export function CluePanel({ caseId, caseSlug, clues, nodes }: { caseId: string; caseSlug: string; clues: StoryClueRow[]; nodes: StoryNodeRow[] }) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const typeLabel = (k: string) => CLUE_TYPES.find((t) => t.key === k)?.label ?? k

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center">
        <p className="text-muted-foreground text-sm">단서 {clues.length}개</p>
        <Button type="button" size="sm" className="ml-auto" onClick={() => setDraft(emptyDraft(clues.length))}>
          <Plus />
          단서 추가
        </Button>
      </div>
      <ul className="flex flex-col gap-2">
        {clues.map((c) => (
          <li key={c.id} className="bg-card flex items-start gap-2 rounded-xl border p-3">
            <span className="bg-secondary text-secondary-foreground rounded-md px-1.5 py-0.5 text-xs font-semibold">🧩 {typeLabel(c.clue_type)}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-medium">{c.title}</span>
                {c.is_spoiler ? <span className="bg-muted text-muted-foreground rounded px-1.5 text-[11px]">스포일러</span> : null}
              </div>
              <p className="text-muted-foreground line-clamp-2 text-xs">{c.description}</p>
              {c.linked_node_ids.length ? <p className="text-muted-foreground mt-0.5 text-[11px]">연관 노드 {c.linked_node_ids.length}개</p> : null}
            </div>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="편집" onClick={() => setDraft({ ...c })}>
              <Pencil />
            </Button>
            <DeleteButton size="icon-sm" action={() => deleteClue(c.id, caseId)} description="노드의 필요 단서 목록에서도 제거됩니다." />
          </li>
        ))}
        {!clues.length ? <li className="bg-card text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">등록된 단서가 없습니다.</li> : null}
      </ul>
      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "단서 편집" : "단서 추가"}</DialogTitle>
          </DialogHeader>
          {draft ? <ClueForm key={draft.id || "new"} caseId={caseId} caseSlug={caseSlug} initial={draft} nodes={nodes} onDone={() => setDraft(null)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ClueForm({ caseId, caseSlug, initial, nodes, onDone }: { caseId: string; caseSlug: string; initial: Draft; nodes: StoryNodeRow[]; onDone: () => void }) {
  const [d, setD] = useState<Draft>(initial)
  const set = <K extends keyof Draft>(k: K, val: Draft[K]) => setD((p) => ({ ...p, [k]: val }))
  const { pending, run, errorOf } = useAdminAction()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(() => saveClue({ ...d, id: d.id || undefined, case_id: caseId }), { success: "저장했습니다.", onSuccess: onDone })
  }

  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
      <Field label="제목" required error={errorOf("title")}>
        <TextInput value={d.title} onChange={(x) => set("title", x)} placeholder="깨진 유리구두 조각" />
      </Field>
      <Field label="유형">
        <NativeSelect value={d.clue_type} onChange={(x) => set("clue_type", x as Draft["clue_type"])} options={toOptions(CLUE_TYPES)} />
      </Field>
      <Field label="획득 위치 힌트 (비-스포일러)" className="md:col-span-2">
        <TextInput value={d.location_hint} onChange={(x) => set("location_hint", x)} />
      </Field>
      <Field label="상세 내용" required className="md:col-span-2" error={errorOf("description")}>
        <TextArea value={d.description} onChange={(x) => set("description", x)} rows={4} />
      </Field>
      <Field label="연관 노드" className="md:col-span-2">
        <MultiPicker options={nodes.map((n) => ({ value: n.id, label: n.title }))} value={d.linked_node_ids} onChange={(x) => set("linked_node_ids", x)} emptyText="노드가 없습니다." />
      </Field>
      <Field label="아이콘">
        <ImageUploadField folder="clues" slugHint={`${caseSlug}-clue`} value={d.icon_url} onChange={(x) => set("icon_url", x)} maxSize={256} />
      </Field>
      <Field label="정렬">
        <NumberInput value={d.sort_order} onChange={(x) => set("sort_order", x ?? 0)} />
      </Field>
      <SwitchField label="스포일러 단서" checked={d.is_spoiler} onChange={(x) => set("is_spoiler", x)} />
      <div className="md:col-span-2">
        <SubmitButton pending={pending} />
      </div>
    </form>
  )
}
