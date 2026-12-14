"use client"

import { CornerDownRight, Lock, Pencil, Plus } from "lucide-react"
import { useMemo, useState } from "react"

import { Field, MultiPicker, NativeSelect, NumberInput, SwitchField, TextArea, TextInput } from "@/components/admin/fields"
import { DeleteButton, SubmitButton } from "@/components/admin/form-parts"
import { useAdminAction } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { STORY_NODE_TYPES } from "@/lib/constants/admin"
import { cn } from "@/lib/utils"
import { buildTree, wouldCreateCycle, type TreeNode } from "@/lib/validators/tree"
import type { StoryClueRow, StoryNodeRow } from "@/types/database"

import { deleteNode, saveNode } from "../actions"

type Draft = Omit<StoryNodeRow, "created_at" | "updated_at" | "case_id">

const emptyDraft = (parent: string | null, sort = 0): Draft => ({
  id: "",
  parent_node_id: parent,
  node_type: parent ? "choice" : "scene",
  title: "",
  choice_label: null,
  required_clue_ids: [],
  outcome_summary: null,
  reward_note: null,
  is_missable: false,
  is_spoiler: true,
  layout_meta: {},
  sort_order: sort,
})

const typeMeta = (k: string) => STORY_NODE_TYPES.find((t) => t.key === k) ?? STORY_NODE_TYPES[0]

export function BranchTreeEditor({ caseId, nodes, clues }: { caseId: string; nodes: StoryNodeRow[]; clues: StoryClueRow[] }) {
  const tree = useMemo(() => buildTree(nodes), [nodes])
  const clueTitle = useMemo(() => new Map(clues.map((c) => [c.id, c.title])), [clues])
  const [draft, setDraft] = useState<Draft | null>(null)

  const childCount = (parent: string | null) => nodes.filter((n) => n.parent_node_id === parent).length

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <p className="text-muted-foreground text-sm">노드 {nodes.length}개 · 루트에서 자식으로 분기합니다.</p>
        <Button type="button" size="sm" className="ml-auto" onClick={() => setDraft(emptyDraft(null, childCount(null)))}>
          <Plus />
          루트 노드 추가
        </Button>
      </div>
      {tree.length ? (
        <ul className="bg-card flex flex-col gap-1 rounded-xl border p-3">
          {tree.map((n) => (
            <TreeItem
              key={n.id}
              node={n}
              depth={0}
              clueTitle={clueTitle}
              onEdit={(row) => setDraft({ ...row })}
              onAddChild={(parentId) => setDraft(emptyDraft(parentId, childCount(parentId)))}
              caseId={caseId}
            />
          ))}
        </ul>
      ) : (
        <p className="bg-card text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">분기 노드가 없습니다. 루트 장면부터 추가하세요.</p>
      )}
      <NodeDialog caseId={caseId} draft={draft} onClose={() => setDraft(null)} nodes={nodes} clues={clues} />
    </div>
  )
}

function TreeItem({
  node,
  depth,
  clueTitle,
  onEdit,
  onAddChild,
  caseId,
}: {
  node: TreeNode<StoryNodeRow>
  depth: number
  clueTitle: Map<string, string>
  onEdit: (row: StoryNodeRow) => void
  onAddChild: (parentId: string) => void
  caseId: string
}) {
  const meta = typeMeta(node.node_type)
  const { children, ...row } = node
  return (
    <li>
      <div className="hover:bg-muted/50 group flex items-start gap-2 rounded-lg px-2 py-1.5" style={{ paddingLeft: depth * 20 + 8 }}>
        {depth > 0 ? <CornerDownRight className="text-primary/60 mt-1 size-4 shrink-0" /> : null}
        <span className={cn("mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold", meta.className)}>
          {meta.icon} {meta.label}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {node.choice_label ? <span className="text-muted-foreground text-xs">「{node.choice_label}」→</span> : null}
            <span className="font-medium">{node.title}</span>
            {node.is_missable ? <span className="rounded bg-rose-100 px-1.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">놓치기 쉬움</span> : null}
            {node.is_spoiler ? <span className="bg-muted text-muted-foreground rounded px-1.5 text-[11px]">스포일러</span> : null}
            {node.reward_note ? <span className="rounded bg-amber-100 px-1.5 text-[11px] text-amber-800 dark:bg-amber-950 dark:text-amber-300">🎁 보상</span> : null}
          </div>
          {node.required_clue_ids.length ? (
            <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1 text-xs">
              <Lock className="size-3" />
              {node.required_clue_ids.map((id) => (
                <span key={id} className="rounded border px-1">
                  🧩 {clueTitle.get(id) ?? "삭제된 단서"}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-1 opacity-70 group-hover:opacity-100">
          <Button type="button" size="icon-sm" variant="ghost" aria-label="자식 노드 추가" onClick={() => onAddChild(node.id)}>
            <Plus />
          </Button>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="편집" onClick={() => onEdit(row)}>
            <Pencil />
          </Button>
          <DeleteButton size="icon-sm" action={() => deleteNode(node.id, caseId)} description="자식 노드는 루트로 승격되고, 단서의 연관 노드 연결도 해제됩니다." />
        </div>
      </div>
      {children.length ? (
        <ul className="flex flex-col gap-1">
          {children.map((c) => (
            <TreeItem key={c.id} node={c} depth={depth + 1} clueTitle={clueTitle} onEdit={onEdit} onAddChild={onAddChild} caseId={caseId} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

function NodeDialog({
  caseId,
  draft,
  onClose,
  nodes,
  clues,
}: {
  caseId: string
  draft: Draft | null
  onClose: () => void
  nodes: StoryNodeRow[]
  clues: StoryClueRow[]
}) {
  return (
    <Dialog open={!!draft} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{draft?.id ? "노드 편집" : "노드 추가"}</DialogTitle>
        </DialogHeader>
        {draft ? <NodeForm key={draft.id || `new-${draft.parent_node_id}`} caseId={caseId} initial={draft} onDone={onClose} nodes={nodes} clues={clues} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function NodeForm({
  caseId,
  initial,
  onDone,
  nodes,
  clues,
}: {
  caseId: string
  initial: Draft
  onDone: () => void
  nodes: StoryNodeRow[]
  clues: StoryClueRow[]
}) {
  const [d, setD] = useState<Draft>(initial)
  const set = <K extends keyof Draft>(k: K, val: Draft[K]) => setD((p) => ({ ...p, [k]: val }))
  const { pending, run, errorOf } = useAdminAction()

  // 사이클이 생기지 않는 노드만 부모 후보로 노출
  const parentOptions = nodes
    .filter((n) => !d.id || !wouldCreateCycle(nodes, d.id, n.id))
    .map((n) => ({ value: n.id, label: `${typeMeta(n.node_type).icon} ${n.title}` }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    run(() => saveNode({ ...d, id: d.id || undefined, case_id: caseId }), { success: "저장했습니다.", onSuccess: onDone })
  }

  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
      <Field label="노드 유형">
        <NativeSelect value={d.node_type} onChange={(x) => set("node_type", x as Draft["node_type"])} options={STORY_NODE_TYPES.map((t) => ({ value: t.key, label: `${t.icon} ${t.label}` }))} />
      </Field>
      <Field label="부모 노드">
        <NativeSelect value={d.parent_node_id} onChange={(x) => set("parent_node_id", x || null)} placeholder="(루트)" options={parentOptions} />
      </Field>
      <Field label="제목" required className="md:col-span-2" error={errorOf("title")}>
        <TextInput value={d.title} onChange={(x) => set("title", x)} placeholder="무도회장 알리바이 추궁" />
      </Field>
      <Field label="선택지 문구" hint="부모 노드에서 이 노드로 이어지는 선택지" className="md:col-span-2">
        <TextInput value={d.choice_label} onChange={(x) => set("choice_label", x)} />
      </Field>
      <Field label="필요 단서 (퍼즐 슬롯)" className="md:col-span-2" hint="이 추리/선택지를 여는 데 필요한 단서">
        <MultiPicker options={clues.map((c) => ({ value: c.id, label: c.title }))} value={d.required_clue_ids} onChange={(x) => set("required_clue_ids", x)} emptyText="먼저 단서를 등록하세요." />
      </Field>
      <Field label="결과 / 정답 해설" className="md:col-span-2">
        <TextArea value={d.outcome_summary} onChange={(x) => set("outcome_summary", x)} rows={3} />
      </Field>
      <Field label="숨겨진 보상 메모">
        <TextInput value={d.reward_note} onChange={(x) => set("reward_note", x)} placeholder="동기 카드, 업적, 호감도 +1" />
      </Field>
      <Field label="정렬 (형제 간)">
        <NumberInput value={d.sort_order} onChange={(x) => set("sort_order", x ?? 0)} />
      </Field>
      <SwitchField label="놓치기 쉬운 분기 (Missable)" checked={d.is_missable} onChange={(x) => set("is_missable", x)} />
      <SwitchField label="스포일러" checked={d.is_spoiler} onChange={(x) => set("is_spoiler", x)} />
      <div className="md:col-span-2">
        <SubmitButton pending={pending} />
      </div>
    </form>
  )
}
