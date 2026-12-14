"use client"

import Link from "next/link"
import { useMemo } from "react"

import { RosterEditor } from "@/components/my/roster-editor"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { calcShortfall, type MaterialCost, type MaterialInfo, type RosterInput } from "@/lib/calc/materials"
import type { CharacterListItem } from "@/lib/data/queries"
import { useCollection, useHydrated } from "@/lib/sync/hooks"
import { cn } from "@/lib/utils"
import type { MaterialRow } from "@/types/database"

const DAYS = ["", "월", "화", "수", "목", "금", "토", "일"]
const fmt = (n: number) => n.toLocaleString("ko-KR")

export function Calculator({ characters, materials, costs }: { characters: CharacterListItem[]; materials: MaterialRow[]; costs: MaterialCost[] }) {
  const hydrated = useHydrated()
  const roster = useCollection("roster")
  const owned = useCollection("materials")

  const infos: MaterialInfo[] = useMemo(() => materials.map((m) => ({ ...m, open_days: m.open_days })), [materials])
  const matById = useMemo(() => new Map(materials.map((m) => [m.id, m])), [materials])
  const inputs: RosterInput[] = useMemo(
    () =>
      characters
        .filter((c) => roster.values[c.id]?.owned)
        .map((c) => {
          const r = roster.values[c.id]
          return { characterId: c.id, currentLevel: r.current_level, targetLevel: r.target_level, skillLevels: r.skill_levels, targetSkills: r.target_skills }
        }),
    [characters, roster.values],
  )
  const result = useMemo(() => calcShortfall(inputs, costs, infos, owned.values), [inputs, costs, infos, owned.values])

  if (!hydrated) return <div className="bg-muted h-48 animate-pulse rounded-xl" />

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>필요 재화 · 활력</CardTitle>
          <CardDescription>
            보유 캐릭터의 현재→목표 구간(돌파·스킬)에 필요한 재화에서 보유량을 뺀 부족분입니다. 경험치(레벨) 재화는 데이터가 없어 포함되지 않으며, 레벨→돌파 단계는 가정값입니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {inputs.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              보유 캐릭터가 없습니다. 아래에서 보유를 체크하거나 <Link href="/my" className="text-primary underline">내 정보</Link>에서 설정하세요.
            </p>
          ) : result.rows.length === 0 ? (
            <p className="text-muted-foreground text-sm">설정한 목표 구간에 필요한 재화가 없습니다.</p>
          ) : (
            <>
              <p className="text-sm">
                필요 활력 합계 <span className="text-primary text-lg font-bold tabular-nums">{fmt(result.totalStamina)}</span>
                <span className="text-muted-foreground ml-2 text-xs">(드랍 정보가 있는 재화 기준)</span>
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-muted-foreground text-xs">
                    <tr className="border-b text-right">
                      <th className="py-2 text-left font-medium">재화</th>
                      <th className="px-2 font-medium">필요</th>
                      <th className="px-2 font-medium">보유</th>
                      <th className="px-2 font-medium">부족</th>
                      <th className="px-2 font-medium">횟수</th>
                      <th className="pl-2 font-medium">활력</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((r) => {
                      const m = matById.get(r.materialId)
                      return (
                        <tr key={r.materialId} className="border-b text-right tabular-nums last:border-0">
                          <td className="py-2 text-left">
                            <span className="font-medium">{m?.name_ko ?? "알 수 없는 재화"}</span>
                            {m?.farm_location ? <span className="text-muted-foreground block text-[11px]">{m.farm_location}{m.open_days?.length ? ` · ${m.open_days.map((d) => DAYS[d] ?? d).join("·")}` : ""}</span> : null}
                          </td>
                          <td className="px-2">{fmt(r.need)}</td>
                          <td className="px-2">
                            <Input
                              type="number"
                              min={0}
                              aria-label={`${m?.name_ko} 보유량`}
                              value={r.owned}
                              onChange={(e) => owned.set(r.materialId, Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                              className="ml-auto h-7 w-24 text-right"
                            />
                          </td>
                          <td className={cn("px-2 font-semibold", r.shortfall > 0 ? "text-rose-600 dark:text-rose-300" : "text-emerald-600 dark:text-emerald-300")}>
                            {r.shortfall > 0 ? fmt(r.shortfall) : <Badge variant="secondary">충분</Badge>}
                          </td>
                          <td className="px-2">{r.runs === null ? "-" : r.runs}</td>
                          <td className="pl-2">{r.stamina === null ? "-" : fmt(r.stamina)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">육성 목표</h2>
        <RosterEditor characters={characters} />
      </section>
    </div>
  )
}
