"use client"

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo } from "react"

import { Field, MultiPicker, NativeSelect, NumberInput, TagsInput, TextArea, TextInput } from "@/components/admin/fields"
import { DeleteButton, FormSection, StatusPublishFields, SubmitButton } from "@/components/admin/form-parts"
import { useAdminAction, useObjectState } from "@/components/admin/use-admin-action"
import { ElementBadge } from "@/components/element-badge"
import { Button } from "@/components/ui/button"
import { PARTY_TIERS, toOptions } from "@/lib/constants/admin"
import { CATALYST_MAX_PER_SLOT, CATALYST_MAX_TOTAL_COST, COMBAT_ROLES, REACTOR_ELEMENTS } from "@/lib/constants/game"
import { cn } from "@/lib/utils"
import { evaluateCatalystPlan } from "@/lib/validators/catalyst"
import type { PartyPresetRow } from "@/types/database"

import { deleteParty, saveParty } from "./actions"
import type { PartyEditorOptions } from "./data"

const SLOTS = [1, 2, 3, 4] as const

type Member = { slot: number; character_id: string; role_label: string | null; alt_character_ids: string[]; alt_note: string | null }
type Step = { character_id: string; action: string; trigger_note: string | null; duration_sec: number | null }

type Values = Omit<PartyPresetRow, "created_at" | "updated_at" | "members" | "catalyst_plan" | "rotation_timeline"> & {
  members: Member[]
  catalysts: Record<number, string[]>
  rotation: Step[]
}

function fromRow(row?: PartyPresetRow): Values {
  const rawMembers = (Array.isArray(row?.members) ? row.members : []) as Partial<Member>[]
  const plan = (row?.catalyst_plan && typeof row.catalyst_plan === "object" && !Array.isArray(row.catalyst_plan) ? row.catalyst_plan : {}) as {
    slots?: { slot: number; catalyst_ids: string[] }[]
  }
  const rotation = (Array.isArray(row?.rotation_timeline) ? row.rotation_timeline : []) as Partial<Step>[]
  return {
    id: row?.id ?? "",
    slug: row?.slug ?? "",
    title: row?.title ?? "",
    tier_type: row?.tier_type ?? "biS",
    main_element: row?.main_element ?? null,
    tags: row?.tags ?? [],
    pros: row?.pros ?? [],
    cons: row?.cons ?? [],
    summary: row?.summary ?? null,
    status: row?.status ?? "draft",
    publish_at: row?.publish_at ?? null,
    patch_version: row?.patch_version ?? "1.0",
    external_key: row?.external_key ?? null,
    source_hash: row?.source_hash ?? null,
    members: SLOTS.map((slot) => {
      const m = rawMembers.find((x) => x.slot === slot)
      return {
        slot,
        character_id: m?.character_id ?? "",
        role_label: m?.role_label ?? null,
        alt_character_ids: m?.alt_character_ids ?? [],
        alt_note: m?.alt_note ?? null,
      }
    }),
    catalysts: Object.fromEntries(SLOTS.map((slot) => [slot, plan.slots?.find((s) => s.slot === slot)?.catalyst_ids ?? []])),
    rotation: rotation.map((s) => ({
      character_id: s.character_id ?? "",
      action: s.action ?? "",
      trigger_note: s.trigger_note ?? null,
      duration_sec: s.duration_sec ?? null,
    })),
  }
}

export function PartyEditor({ initial, options }: { initial?: PartyPresetRow; options: PartyEditorOptions }) {
  const router = useRouter()
  const [v, set, setAll] = useObjectState<Values>(fromRow(initial))
  const { pending, run, errorOf } = useAdminAction()

  const charById = useMemo(() => new Map(options.characters.map((c) => [c.id, c])), [options.characters])
  const catById = useMemo(() => new Map(options.catalysts.map((c) => [c.id, c])), [options.catalysts])
  const costMap = useMemo(() => new Map(options.catalysts.map((c) => [c.id, c.cost])), [options.catalysts])

  const activeMembers = v.members.filter((m) => m.character_id)
  const evaluation = evaluateCatalystPlan(
    { slots: SLOTS.map((slot) => ({ slot, catalyst_ids: v.catalysts[slot] ?? [] })) },
    costMap,
  )
  const over = evaluation.totalCost > CATALYST_MAX_TOTAL_COST
  const pct = Math.min(100, (evaluation.totalCost / CATALYST_MAX_TOTAL_COST) * 100)

  const synergyTally = useMemo(() => {
    const tally = new Map<string, number>()
    for (const slot of SLOTS) for (const id of v.catalysts[slot] ?? []) for (const tag of catById.get(id)?.synergy_tags ?? []) tally.set(tag, (tally.get(tag) ?? 0) + 1)
    return [...tally].sort((a, b) => b[1] - a[1])
  }, [v.catalysts, catById])

  const setMember = (slot: number, patch: Partial<Member>) =>
    setAll((prev) => ({ ...prev, members: prev.members.map((m) => (m.slot === slot ? { ...m, ...patch } : m)) }))
  const setSlotCatalysts = (slot: number, ids: string[]) => setAll((prev) => ({ ...prev, catalysts: { ...prev.catalysts, [slot]: ids } }))
  const setStep = (i: number, patch: Partial<Step>) =>
    setAll((prev) => ({ ...prev, rotation: prev.rotation.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }))
  const moveStep = (i: number, dir: -1 | 1) =>
    setAll((prev) => {
      const next = [...prev.rotation]
      const j = i + dir
      if (j < 0 || j >= next.length) return prev
      ;[next[i], next[j]] = [next[j], next[i]]
      return { ...prev, rotation: next }
    })

  const memberOptions = activeMembers.map((m) => ({ value: m.character_id, label: `${m.slot}. ${charById.get(m.character_id)?.name_ko ?? "?"}` }))
  const characterOptions = options.characters.map((c) => ({
    value: c.id,
    label: `★${c.rarity} ${c.name_ko}`,
    hint: COMBAT_ROLES.find((r) => r.key === c.role)?.label,
  }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const memberIds = new Set(activeMembers.map((m) => m.character_id))
    run(
      () =>
        saveParty({
          id: v.id || undefined,
          slug: v.slug,
          title: v.title,
          tier_type: v.tier_type,
          main_element: v.main_element,
          tags: v.tags,
          pros: v.pros,
          cons: v.cons,
          summary: v.summary,
          status: v.status,
          publish_at: v.publish_at,
          patch_version: v.patch_version,
          external_key: v.external_key,
          source_hash: v.source_hash,
          members: activeMembers,
          // 비어 있는 슬롯 멤버의 촉매는 저장하지 않음
          catalyst_plan: {
            slots: activeMembers.map((m) => ({ slot: m.slot, catalyst_ids: v.catalysts[m.slot] ?? [] })),
          },
          rotation_timeline: v.rotation
            .filter((s) => s.character_id && memberIds.has(s.character_id))
            .map((s, i) => ({ ...s, step: i + 1 })),
        }),
      {
        success: "저장했습니다.",
        onSuccess: (r) => {
          if (!v.id && r.id) router.push(`/admin/parties/${r.id}`)
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormSection title="파티 정보">
        <Field label="제목" required error={errorOf("title")}>
          <TextInput value={v.title} onChange={(x) => set("title", x)} placeholder="신데렐라 출혈 폭딜 고점 파티" />
        </Field>
        <Field label="slug" required error={errorOf("slug")}>
          <TextInput value={v.slug} onChange={(x) => set("slug", x.toLowerCase())} />
        </Field>
        <Field label="분류">
          <NativeSelect value={v.tier_type} onChange={(x) => set("tier_type", x as Values["tier_type"])} options={toOptions(PARTY_TIERS)} />
        </Field>
        <Field label="메인 속성">
          <NativeSelect value={v.main_element} onChange={(x) => set("main_element", (x || null) as Values["main_element"])} placeholder="(혼합)" options={toOptions(REACTOR_ELEMENTS)} />
        </Field>
        <Field label="태그">
          <TagsInput value={v.tags} onChange={(x) => set("tags", x)} placeholder="고점, 그로기 특화" />
        </Field>
        <Field label="요약">
          <TextArea value={v.summary} onChange={(x) => set("summary", x)} rows={2} />
        </Field>
        <Field label="장점">
          <TagsInput value={v.pros} onChange={(x) => set("pros", x)} />
        </Field>
        <Field label="단점">
          <TagsInput value={v.cons} onChange={(x) => set("cons", x)} />
        </Field>
      </FormSection>

      {/* 4인 슬롯 + 촉매 */}
      <section className="bg-card rounded-xl border p-4 md:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="text-base font-semibold">4인 슬롯 · 촉매 배치</h2>
          <div className="ml-auto flex min-w-60 flex-1 items-center gap-3 md:max-w-sm">
            <div className="bg-muted h-2.5 flex-1 overflow-hidden rounded-full" role="meter" aria-valuenow={evaluation.totalCost} aria-valuemax={CATALYST_MAX_TOTAL_COST} aria-label="촉매 코스트">
              <div className={cn("h-full transition-all", over ? "bg-destructive" : "bg-gradient-to-r from-violet-500 to-indigo-500")} style={{ width: `${pct}%` }} />
            </div>
            <span className={cn("text-sm font-bold tabular-nums", over && "text-destructive")}>
              {evaluation.totalCost} / {CATALYST_MAX_TOTAL_COST}
            </span>
          </div>
        </div>
        {evaluation.errors.length ? (
          <ul className="border-destructive/40 bg-destructive/5 text-destructive mb-4 rounded-lg border p-3 text-sm">
            {evaluation.errors.map((e) => (
              <li key={e}>⚠ {e}</li>
            ))}
          </ul>
        ) : null}
        <div className="grid gap-3 lg:grid-cols-2">
          {v.members.map((m) => {
            const ch = charById.get(m.character_id)
            const slotIds = v.catalysts[m.slot] ?? []
            const full = slotIds.length >= CATALYST_MAX_PER_SLOT
            return (
              <div key={m.slot} className="rounded-xl border p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-full text-xs font-bold">{m.slot}</span>
                  {ch ? <ElementBadge element={ch.element} /> : null}
                  <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                    촉매 {slotIds.length}/{CATALYST_MAX_PER_SLOT} · {evaluation.slotCosts[m.slot] ?? 0}코
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="캐릭터">
                    <NativeSelect
                      value={m.character_id}
                      onChange={(x) => setMember(m.slot, { character_id: x })}
                      placeholder="(빈 슬롯)"
                      options={characterOptions.filter((o) => o.value === m.character_id || !v.members.some((mm) => mm.character_id === o.value))}
                    />
                  </Field>
                  <Field label="역할 라벨">
                    <TextInput value={m.role_label} onChange={(x) => setMember(m.slot, { role_label: x })} placeholder="메인 딜러" />
                  </Field>
                </div>
                {m.character_id ? (
                  <>
                    <div className="mt-2">
                      <p className="mb-1 text-xs font-medium">촉매</p>
                      <div className="flex min-h-7 flex-wrap gap-1">
                        {slotIds.map((id, idx) => (
                          <span key={`${id}-${idx}`} className="bg-accent text-accent-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs">
                            {catById.get(id)?.name_ko ?? "?"} <b className="tabular-nums">{catById.get(id)?.cost}</b>
                            <button type="button" aria-label="제거" onClick={() => setSlotCatalysts(m.slot, slotIds.filter((_, i) => i !== idx))}>
                              <X className="size-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <NativeSelect
                        className="mt-1"
                        value=""
                        disabled={full}
                        onChange={(x) => x && setSlotCatalysts(m.slot, [...slotIds, x])}
                        placeholder={full ? "슬롯 가득 참 (최대 3개)" : "+ 촉매 추가"}
                        options={options.catalysts
                          .filter((c) => !slotIds.includes(c.id))
                          .map((c) => {
                            const after = evaluation.totalCost + c.cost
                            return { value: c.id, label: `${c.cost}코 · ${c.name_ko}${after > CATALYST_MAX_TOTAL_COST ? " (초과)" : ""}` }
                          })}
                      />
                    </div>
                    <details className="mt-2">
                      <summary className="text-muted-foreground cursor-pointer text-xs">대체 캐릭터 ({m.alt_character_ids.length})</summary>
                      <div className="mt-2 flex flex-col gap-2">
                        <MultiPicker options={characterOptions.filter((o) => o.value !== m.character_id)} value={m.alt_character_ids} onChange={(x) => setMember(m.slot, { alt_character_ids: x })} />
                        <TextInput value={m.alt_note} onChange={(x) => setMember(m.slot, { alt_note: x })} placeholder="교체 시 딜 하락폭 / 운영 변화 코멘트" />
                      </div>
                    </details>
                  </>
                ) : null}
              </div>
            )
          })}
        </div>
        {synergyTally.length ? (
          <div className="mt-3 flex flex-wrap items-center gap-1 text-xs">
            <span className="text-muted-foreground mr-1">활성 시너지:</span>
            {synergyTally.map(([tag, n]) => (
              <span key={tag} className="rounded-md border px-2 py-0.5">
                {tag} ×{n}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      {/* 퀵스왑 로테이션 */}
      <section className="bg-card rounded-xl border p-4 md:p-5">
        <div className="mb-3 flex items-center">
          <h2 className="text-base font-semibold">퀵스왑 로테이션 타임라인</h2>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="ml-auto"
            disabled={!activeMembers.length}
            onClick={() => set("rotation", [...v.rotation, { character_id: activeMembers[0]?.character_id ?? "", action: "", trigger_note: null, duration_sec: null }])}
          >
            <Plus />
            스텝 추가
          </Button>
        </div>
        {v.rotation.length ? (
          <>
            <ol className="mb-4 flex items-stretch gap-1 overflow-x-auto pb-2" aria-label="타임라인 미리보기">
              {v.rotation.map((s, i) => {
                const ch = charById.get(s.character_id)
                return (
                  <li key={i} className="flex items-center gap-1">
                    <div className="bg-accent/60 min-w-28 rounded-lg border px-2 py-1.5 text-xs">
                      <div className="text-muted-foreground tabular-nums">
                        #{i + 1}
                        {s.duration_sec ? ` · ${s.duration_sec}s` : ""}
                      </div>
                      <div className="font-semibold">{ch?.name_ko ?? "?"}</div>
                      <div className="truncate">{s.action || "—"}</div>
                    </div>
                    {i < v.rotation.length - 1 ? <span className="text-primary">→</span> : null}
                  </li>
                )
              })}
            </ol>
            <div className="flex flex-col gap-2">
              {v.rotation.map((s, i) => (
                <div key={i} className="grid items-end gap-2 rounded-lg border p-2 md:grid-cols-[2rem_1fr_2fr_2fr_6rem_auto]">
                  <span className="text-muted-foreground pb-2 text-xs tabular-nums">#{i + 1}</span>
                  <NativeSelect value={s.character_id} onChange={(x) => setStep(i, { character_id: x })} options={memberOptions} placeholder="캐릭터" />
                  <TextInput value={s.action} onChange={(x) => setStep(i, { action: x })} placeholder="액션 (예: 그로기 누적)" />
                  <TextInput value={s.trigger_note} onChange={(x) => setStep(i, { trigger_note: x })} placeholder="트리거/조건" />
                  <NumberInput value={s.duration_sec} min={0} step={0.5} onChange={(x) => setStep(i, { duration_sec: x })} placeholder="초" />
                  <div className="flex gap-1">
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="위로" onClick={() => moveStep(i, -1)}>
                      <ArrowUp />
                    </Button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="아래로" onClick={() => moveStep(i, 1)}>
                      <ArrowDown />
                    </Button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="삭제" onClick={() => set("rotation", v.rotation.filter((_, idx) => idx !== i))}>
                      <X />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">멤버를 지정한 뒤 스텝을 추가하세요. 예: 서포터 버프 → 제압 그로기 누적 → 전술 습격 스왑 → 딜러 처형기</p>
        )}
      </section>

      <FormSection title="공개 · 버전">
        <StatusPublishFields status={v.status} publishAt={v.publish_at} patchVersion={v.patch_version} onChange={(p) => setAll((prev) => ({ ...prev, ...p }))} />
        <Field label="external_key">
          <TextInput value={v.external_key} onChange={(x) => set("external_key", x)} />
        </Field>
      </FormSection>

      <div className="flex items-center gap-2">
        <SubmitButton pending={pending} disabled={over || !activeMembers.length}>
          {over ? "코스트 초과 — 저장 불가" : "저장"}
        </SubmitButton>
        {v.id ? (
          <div className="ml-auto">
            <DeleteButton action={() => deleteParty(v.id)} redirectTo="/admin/parties" />
          </div>
        ) : null}
      </div>
    </form>
  )
}
