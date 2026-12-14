"use client"

import { CopyIcon, DownloadIcon, PlusIcon, SaveIcon, Share2Icon, Trash2Icon, XIcon } from "lucide-react"
import Link from "next/link"
import { useCallback, useMemo, useSyncExternalStore } from "react"
import { toast } from "sonner"

import { BuildSummary, type SummarySlot } from "@/components/party/build-summary"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { makeShareCode } from "@/lib/builder/party"
import { CATALYST_MAX_PER_SLOT, CATALYST_MAX_TOTAL_COST, elementLabel } from "@/lib/constants/game"
import type { CharacterListItem } from "@/lib/data/queries"
import { parseCatalystPlan, parseMembers } from "@/lib/data/parse"
import { useCollectionMap, useHydrated, useSyncStatus } from "@/lib/sync/hooks"
import { removeItem, setItem } from "@/lib/sync/store"
import { evaluateCatalystPlan } from "@/lib/validators/catalyst"
import { cn } from "@/lib/utils"
import type { CatalystRow, Json } from "@/types/database"

type Draft = { title: string; slots: { characterId: string | null; catalystIds: string[] }[] }
const EMPTY_DRAFT: Draft = { title: "내 파티", slots: [0, 1, 2, 3].map(() => ({ characterId: null, catalystIds: [] })) }
const DRAFT_KEY = "sp:builder:draft"

// 초안은 이 기기에만 보관(동기화 대상 아님). 저장 버튼으로 user_party_builds(동기화 컬렉션)에 기록한다.
const draftListeners = new Set<() => void>()
let draftRaw: string | null | undefined
function readDraftRaw(): string | null {
  if (draftRaw === undefined) {
    try {
      draftRaw = localStorage.getItem(DRAFT_KEY)
    } catch {
      draftRaw = null
    }
  }
  return draftRaw
}
function writeDraft(d: Draft) {
  draftRaw = JSON.stringify(d)
  try {
    localStorage.setItem(DRAFT_KEY, draftRaw)
  } catch {
    /* noop */
  }
  draftListeners.forEach((l) => l())
}
function useDraft(): Draft {
  const raw = useSyncExternalStore(
    (cb) => {
      draftListeners.add(cb)
      return () => draftListeners.delete(cb)
    },
    readDraftRaw,
    () => null,
  )
  return useMemo(() => {
    try {
      const p = raw ? (JSON.parse(raw) as Partial<Draft>) : null
      if (!p || !Array.isArray(p.slots)) return EMPTY_DRAFT
      return {
        title: typeof p.title === "string" ? p.title.slice(0, 60) : EMPTY_DRAFT.title,
        slots: [0, 1, 2, 3].map((i) => {
          const s = p.slots![i]
          return {
            characterId: typeof s?.characterId === "string" ? s.characterId : null,
            catalystIds: Array.isArray(s?.catalystIds) ? s.catalystIds.filter((x): x is string => typeof x === "string").slice(0, CATALYST_MAX_PER_SLOT) : [],
          }
        }),
      }
    } catch {
      return EMPTY_DRAFT
    }
  }, [raw])
}

export function CatalystBuilder({ characters, catalysts }: { characters: CharacterListItem[]; catalysts: CatalystRow[] }) {
  const hydrated = useHydrated()
  const draft = useDraft()
  const saved = useCollectionMap("partyBuilds")
  const status = useSyncStatus()

  const charById = useMemo(() => new Map(characters.map((c) => [c.id, c])), [characters])
  const catById = useMemo(() => new Map(catalysts.map((c) => [c.id, c])), [catalysts])
  const costMap = useMemo(() => new Map(catalysts.map((c) => [c.id, c.cost])), [catalysts])

  const plan = { slots: draft.slots.map((s, i) => ({ slot: i + 1, catalyst_ids: s.catalystIds })) }
  const ev = evaluateCatalystPlan(plan, costMap)
  const picked = draft.slots.map((s) => s.characterId).filter(Boolean) as string[]
  const complete = picked.length === 4 && new Set(picked).size === 4
  const canExport = complete && ev.ok

  const update = (fn: (d: Draft) => Draft) => writeDraft(fn(draft))
  const setChar = (i: number, id: string | null) =>
    update((d) => ({ ...d, slots: d.slots.map((s, k) => (k === i ? { ...s, characterId: id } : s)) }))
  const addCat = (i: number, id: string) =>
    update((d) => ({ ...d, slots: d.slots.map((s, k) => (k === i && s.catalystIds.length < CATALYST_MAX_PER_SLOT ? { ...s, catalystIds: [...s.catalystIds, id] } : s)) }))
  const removeCat = (i: number, idx: number) =>
    update((d) => ({ ...d, slots: d.slots.map((s, k) => (k === i ? { ...s, catalystIds: s.catalystIds.filter((_, j) => j !== idx) } : s)) }))

  const summarySlots: SummarySlot[] = draft.slots.map((s, i) => ({ slot: i + 1, character: s.characterId ? (charById.get(s.characterId) ?? null) : null, catalystIds: s.catalystIds }))

  const cardUrl = useMemo(() => {
    const p = new URLSearchParams()
    p.set("t", draft.title)
    p.set("c", draft.slots.map((s) => (s.characterId ? (charById.get(s.characterId)?.slug ?? "") : "")).join(","))
    p.set("k", draft.slots.map((s) => s.catalystIds.map((id) => catById.get(id)?.slug ?? "").join(",")).join("."))
    return `/api/party-card?${p.toString()}`
  }, [draft, charById, catById])

  const saveBuild = useCallback(() => {
    if (!canExport) return void toast.error("4명을 모두 다르게 고르고 촉매 규칙을 지켜 주세요.")
    const id = crypto.randomUUID()
    setItem("partyBuilds", id, {
      share_code: makeShareCode((n) => crypto.getRandomValues(new Uint8Array(n))),
      title: draft.title.trim() || "내 파티",
      members: draft.slots.map((s, i) => ({ slot: i + 1, character_id: s.characterId, role_label: null, alt_character_ids: [], alt_note: null })),
      catalyst_plan: { total_cost: ev.totalCost, slots: draft.slots.map((s, i) => ({ slot: i + 1, catalyst_ids: s.catalystIds })) },
      is_public: false,
    })
    toast.success(status.userId ? "내 계정에 저장했어요." : "이 기기에 저장했어요. 로그인하면 계정에 동기화됩니다.")
  }, [canExport, draft, ev.totalCost, status.userId])

  const loadBuild = (members: Json, catalystPlan: Json, title: string) => {
    const m = parseMembers(members)
    const p = parseCatalystPlan(catalystPlan)
    writeDraft({
      title,
      slots: [1, 2, 3, 4].map((n) => ({
        characterId: m.find((x) => x.slot === n)?.characterId ?? null,
        catalystIds: p.slots.find((x) => x.slot === n)?.catalystIds ?? [],
      })),
    })
    toast.success("불러왔어요.")
  }

  const shareUrl = (code: string) => `${window.location.origin}/parties/share/${code}`
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(shareUrl(code))
      toast.success("공유 링크를 복사했어요.")
    } catch {
      toast.error("복사에 실패했어요.")
    }
  }

  if (!hydrated) return <div className="bg-muted h-72 animate-pulse rounded-xl" />

  const savedList = Object.entries(saved).filter(([, e]) => !e.d).sort((a, b) => b[1].t - a[1].t)

  return (
    <div className="space-y-6">
      <div className="bg-card flex flex-wrap items-center gap-2 rounded-xl border p-3">
        <Input aria-label="파티 이름" value={draft.title} maxLength={60} onChange={(e) => update((d) => ({ ...d, title: e.target.value }))} className="h-9 min-w-40 flex-1 font-semibold" />
        <Button onClick={saveBuild} disabled={!canExport}><SaveIcon className="size-4" /> 저장</Button>
        {canExport ? (
          <Button asChild variant="outline"><a href={cardUrl} download={`${draft.title || "party"}.png`}><DownloadIcon className="size-4" /> PNG 카드</a></Button>
        ) : (
          <Button variant="outline" disabled><DownloadIcon className="size-4" /> PNG 카드</Button>
        )}
        <Button variant="ghost" onClick={() => writeDraft(EMPTY_DRAFT)}>초기화</Button>
      </div>

      <ul className="grid gap-3 md:grid-cols-2">
        {draft.slots.map((s, i) => {
          const taken = new Set(picked.filter((id) => id !== s.characterId))
          const slotCost = ev.slotCosts[i + 1] ?? 0
          const remaining = CATALYST_MAX_TOTAL_COST - ev.totalCost
          return (
            <li key={i} className="bg-card space-y-3 rounded-xl border p-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs font-semibold">슬롯 {i + 1}</span>
                <span className="text-muted-foreground text-xs tabular-nums">{slotCost}코스트</span>
              </div>
              <select
                aria-label={`슬롯 ${i + 1} 캐릭터`}
                value={s.characterId ?? ""}
                onChange={(e) => setChar(i, e.target.value || null)}
                className="bg-background h-9 w-full rounded-md border px-2 text-sm"
              >
                <option value="">캐릭터 선택</option>
                {characters.map((c) => (
                  <option key={c.id} value={c.id} disabled={taken.has(c.id)}>
                    {c.name_ko} ({elementLabel(c.element).split(" ")[0]})
                  </option>
                ))}
              </select>
              <ul className="space-y-1.5">
                {s.catalystIds.map((id, idx) => {
                  const c = catById.get(id)
                  return (
                    <li key={`${id}-${idx}`} className="bg-accent/50 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm">
                      <span className="min-w-0 flex-1 truncate">{c?.name_ko ?? "알 수 없음"}</span>
                      <span className="text-primary text-xs font-semibold tabular-nums">{c?.cost ?? "?"}</span>
                      <button type="button" aria-label={`${c?.name_ko} 제거`} onClick={() => removeCat(i, idx)} className="text-muted-foreground hover:text-foreground">
                        <XIcon className="size-3.5" />
                      </button>
                    </li>
                  )
                })}
              </ul>
              {s.catalystIds.length < CATALYST_MAX_PER_SLOT ? (
                <label className="flex items-center gap-2 text-xs">
                  <PlusIcon className="text-muted-foreground size-3.5" />
                  <select
                    aria-label={`슬롯 ${i + 1} 촉매 추가`}
                    value=""
                    onChange={(e) => e.target.value && addCat(i, e.target.value)}
                    className="bg-background h-8 flex-1 rounded-md border px-2 text-xs"
                  >
                    <option value="">촉매 추가 ({s.catalystIds.length}/{CATALYST_MAX_PER_SLOT})</option>
                    {catalysts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_ko} · {c.cost}코{c.cost > remaining ? " (초과)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="text-muted-foreground text-xs">슬롯당 최대 {CATALYST_MAX_PER_SLOT}개까지 장착할 수 있어요.</p>
              )}
            </li>
          )
        })}
      </ul>

      {!complete && picked.length > 0 ? <p className="text-muted-foreground text-xs">저장·공유·PNG는 서로 다른 캐릭터 4명을 모두 고른 뒤 사용할 수 있어요.</p> : null}
      <BuildSummary slots={summarySlots} catalysts={catalysts} />

      <section aria-labelledby="saved" className="space-y-3">
        <h2 id="saved" className="text-lg font-semibold">저장한 빌드</h2>
        {savedList.length === 0 ? <p className="text-muted-foreground bg-card rounded-xl border border-dashed py-8 text-center text-sm">저장한 빌드가 없습니다.</p> : null}
        <ul className="space-y-2">
          {savedList.map(([id, e]) => {
            const synced = e.s === true
            return (
              <li key={id} className="bg-card flex flex-wrap items-center gap-2 rounded-xl border p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{e.v.title}</p>
                  <p className="text-muted-foreground text-[11px] tabular-nums">
                    {new Date(e.t).toLocaleDateString("ko-KR")} · {synced ? (status.userId ? "동기화됨" : "이 기기") : "동기화 대기"}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => loadBuild(e.v.members as Json, e.v.catalyst_plan as Json, e.v.title)}>불러오기</Button>
                <label className={cn("flex items-center gap-1.5 text-xs", !status.userId && "opacity-50")}>
                  <Share2Icon className="size-3.5" /> 공개
                  <Switch
                    checked={e.v.is_public}
                    disabled={!status.userId}
                    aria-label={`${e.v.title} 공개`}
                    onCheckedChange={(v) => setItem("partyBuilds", id, { ...e.v, is_public: v })}
                  />
                </label>
                {e.v.is_public ? (
                  <Button variant="outline" size="sm" disabled={!synced} onClick={() => copy(e.v.share_code)}>
                    <CopyIcon className="size-3.5" /> {synced ? "공유 URL 복사" : "동기화 중…"}
                  </Button>
                ) : null}
                <Button variant="ghost" size="icon" aria-label={`${e.v.title} 삭제`} onClick={() => removeItem("partyBuilds", id)}>
                  <Trash2Icon className="size-4" />
                </Button>
              </li>
            )
          })}
        </ul>
        {!status.userId ? (
          <p className="text-muted-foreground text-xs">
            공유 링크는 로그인한 계정의 빌드만 만들 수 있어요. <Link href="/login?next=/parties/builder" className="text-primary underline">로그인</Link>
          </p>
        ) : null}
      </section>
    </div>
  )
}
