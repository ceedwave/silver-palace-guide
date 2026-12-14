import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { CaseBoard } from "@/components/caseboard/case-board"
import type { BoardCase } from "@/components/caseboard/types"
import { Badge } from "@/components/ui/badge"
import { getCaseDetail, getCases } from "@/lib/data/queries"

export async function generateStaticParams() {
  const cases = await getCases()
  return cases.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: PageProps<"/cases/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const d = await getCaseDetail(slug)
  if (!d) return { title: "사건을 찾을 수 없음" }
  // 스포일러 방지: 노드 내용은 메타데이터에 넣지 않고 도입 요약만 사용
  const title = `${d.case.title} · 추리 수첩`
  const description = d.case.summary ?? `${d.case.chapter_code} 사건 분기·단서 트래커`
  return { title, description, openGraph: { title, description, type: "article" } }
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null)
const str = (v: unknown) => (typeof v === "string" ? v : null)

export default async function CaseDetailPage({ params }: PageProps<"/cases/[slug]">) {
  const { slug } = await params
  const d = await getCaseDetail(slug)
  if (!d) notFound()

  const kase: BoardCase = {
    id: d.case.id,
    slug: d.case.slug,
    title: d.case.title,
    chapterCode: d.case.chapter_code,
    summary: d.case.summary,
    defaultSpoiler: d.case.default_spoiler,
    nodes: d.nodes.map((n) => {
      const meta = (n.layout_meta && typeof n.layout_meta === "object" && !Array.isArray(n.layout_meta) ? n.layout_meta : {}) as Record<string, unknown>
      return {
        id: n.id,
        parentId: n.parent_node_id,
        type: n.node_type,
        title: n.title,
        choiceLabel: n.choice_label,
        requiredClueIds: n.required_clue_ids,
        outcome: n.outcome_summary,
        reward: n.reward_note,
        missable: n.is_missable,
        isSpoiler: n.is_spoiler,
        sortOrder: n.sort_order,
        icon: str(meta.icon),
        x: num(meta.x),
        y: num(meta.y),
      }
    }),
    clues: d.clues.map((c) => ({
      id: c.id,
      title: c.title,
      clueType: c.clue_type,
      locationHint: c.location_hint,
      description: c.description,
      isSpoiler: c.is_spoiler,
    })),
  }

  return (
    <article className="space-y-5">
      <header className="space-y-2">
        <Link href="/cases" className="text-muted-foreground hover:text-foreground text-xs">← 추리 수첩</Link>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{d.case.chapter_code}</Badge>
          <span className="text-muted-foreground text-xs tabular-nums">기준 패치 v{d.case.patch_version}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight [text-wrap:balance]">{d.case.title}</h1>
        {d.case.summary ? <p className="text-muted-foreground text-sm leading-relaxed">{d.case.summary}</p> : null}
      </header>
      <CaseBoard kase={kase} />
    </article>
  )
}
