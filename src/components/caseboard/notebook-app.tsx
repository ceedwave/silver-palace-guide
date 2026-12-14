"use client"

import { NotebookPenIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"

import { NotebookEditor } from "@/components/caseboard/notebook-editor"
import { Button } from "@/components/ui/button"
import { useCollection, useHydrated } from "@/lib/sync/hooks"
import { SyncIndicator } from "@/components/sync/sync-indicator"

export function NotebookApp() {
  const router = useRouter()
  const params = useSearchParams()
  const hydrated = useHydrated()
  const cases = useCollection("customCases")
  const id = params.get("id")

  if (!hydrated) return <div className="bg-muted h-40 animate-pulse rounded-xl" />
  if (id) return <NotebookEditor key={id} id={id} onClose={() => router.push("/cases/notebook")} />

  const entries = Object.entries(cases.map)
    .filter(([, e]) => !e.d)
    .sort((a, b) => b[1].t - a[1].t)

  const create = () => {
    const newId = crypto.randomUUID()
    cases.set(newId, { title: "새 사건 수첩", chapter_tag: null, nodes_json: [], edges_json: [], clues_json: [], hypothesis_md: "" })
    router.push(`/cases/notebook?id=${newId}`)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button onClick={create}><PlusIcon className="size-4" /> 새 사건 수첩</Button>
        <SyncIndicator />
      </div>
      {entries.length === 0 ? (
        <p className="text-muted-foreground bg-card rounded-xl border border-dashed py-14 text-center text-sm">
          아직 만든 수첩이 없어요. 새 수첩에서 장면·분기·퍼즐 노드를 자유롭게 이어 보세요.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {entries.map(([key, e]) => (
            <li key={key} className="bg-card flex items-center gap-3 rounded-xl border p-3">
              <button type="button" onClick={() => router.push(`/cases/notebook?id=${key}`)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="bg-brand-gradient grid size-10 shrink-0 place-items-center rounded-xl text-white"><NotebookPenIcon className="size-5" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{e.v.title || "제목 없음"}</span>
                  <span className="text-muted-foreground block text-xs tabular-nums">
                    {e.v.chapter_tag ? `${e.v.chapter_tag} · ` : ""}{new Date(e.t).toLocaleDateString("ko-KR")} 수정
                  </span>
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`${e.v.title} 삭제`}
                onClick={() => window.confirm(`'${e.v.title || "제목 없음"}' 수첩을 삭제할까요? 다른 기기에서도 삭제됩니다.`) && cases.remove(key)}
              >
                <Trash2Icon className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
