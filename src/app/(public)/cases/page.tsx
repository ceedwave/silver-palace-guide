import { NotebookPenIcon, SearchCheckIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { getCases } from "@/lib/data/queries"

export const metadata: Metadata = {
  title: "추리 수첩",
  description: "공식 사건 분기 트래커 · 단서 퍼즐 · 스포일러 방어 · 자유 사건 수첩",
}

const TYPE_LABEL = { main: "메인", side: "서브", character: "캐릭터", event: "이벤트" } as const

export default async function CasesPage() {
  const cases = await getCases()
  return (
    <>
      <PageHeader title="추리 수첩" description="공식 사건 분기 트래커 · 단서 퍼즐 · 자유 사건 수첩" />
      <div className="space-y-6">
        <Link href="/cases/notebook" className="group block">
          <Card className="group-hover:border-primary/40 bg-accent/40 transition-colors">
            <CardContent className="flex items-center gap-4">
              <div className="bg-brand-gradient grid size-12 shrink-0 place-items-center rounded-2xl text-white">
                <NotebookPenIcon className="size-6" />
              </div>
              <div>
                <p className="font-semibold">자유 사건 수첩</p>
                <p className="text-muted-foreground text-sm">공략이 없는 새 챕터도 직접 장면·분기·퍼즐 노드를 이어 붙여 기록하세요.</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <section aria-labelledby="official" className="space-y-3">
          <h2 id="official" className="text-lg font-semibold">공식 사건</h2>
          {cases.length === 0 ? (
            <p className="text-muted-foreground bg-card rounded-xl border border-dashed py-12 text-center text-sm">공개된 사건이 아직 없습니다.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {cases.map((c) => (
                <li key={c.id}>
                  <Link href={`/cases/${c.slug}`} className="group bg-card hover:border-primary/40 block space-y-2 rounded-xl border p-4 transition-colors">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary">{TYPE_LABEL[c.case_type]}</Badge>
                      <span className="text-muted-foreground text-xs">{c.chapter_code}</span>
                    </div>
                    <p className="group-hover:text-primary flex items-center gap-2 font-semibold [text-wrap:balance]">
                      <SearchCheckIcon className="size-4 shrink-0" />
                      {c.title}
                    </p>
                    {c.summary ? <p className="text-muted-foreground line-clamp-3 text-xs leading-relaxed">{c.summary}</p> : null}
                    <p className="text-muted-foreground text-[11px] tabular-nums">
                      노드 {c.node_count} · 엔딩 {c.ending_count} · 단서 {c.clue_count}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
