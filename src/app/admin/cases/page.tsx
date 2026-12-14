import Link from "next/link"

import { AdminPageHeader, DataTable, EmptyRow, firstParam, formatDateTime, ListFilter, NewButton, sanitizeSearch, Td, Th } from "@/components/admin/page-parts"
import { StatusBadge } from "@/components/admin/status-badge"
import { CONTENT_STATUSES, STORY_CASE_TYPES, toOptions } from "@/lib/constants/admin"
import { createClient } from "@/lib/supabase/server"
import type { ContentStatus } from "@/types/database"

export default async function AdminCasesPage({ searchParams }: PageProps<"/admin/cases">) {
  const sp = await searchParams
  const q = sanitizeSearch(sp.q)
  const status = firstParam(sp.status) as ContentStatus | undefined
  const supabase = await createClient()
  let query = supabase
    .from("story_cases")
    .select("id, slug, chapter_code, title, case_type, sort_order, status, publish_at, updated_at")
    .order("case_type")
    .order("sort_order")
    .limit(300)
  if (q) query = query.or(`title.ilike.*${q}*,slug.ilike.*${q}*,chapter_code.ilike.*${q}*`)
  if (status) query = query.eq("status", status)
  const { data, error } = await query

  return (
    <>
      <AdminPageHeader title="사건 · 단서 · 분기" description="추리 수첩 공식 사건과 스토리 분기 트리" action={<NewButton href="/admin/cases/new" />} />
      <ListFilter q={q} status={status} statusOptions={toOptions(CONTENT_STATUSES)} />
      {error ? <p className="text-destructive mb-2 text-sm">{error.message}</p> : null}
      <DataTable>
        <thead>
          <tr>
            <Th>챕터</Th>
            <Th>제목</Th>
            <Th>분류</Th>
            <Th className="text-right">정렬</Th>
            <Th>상태</Th>
            <Th>수정</Th>
          </tr>
        </thead>
        <tbody>
          {data?.length ? (
            data.map((c) => (
              <tr key={c.id} className="hover:bg-muted/50">
                <Td className="font-mono text-xs whitespace-nowrap">{c.chapter_code}</Td>
                <Td>
                  <Link href={`/admin/cases/${c.id}`} className="hover:text-primary font-medium">
                    {c.title}
                  </Link>
                  <div className="text-muted-foreground font-mono text-xs">{c.slug}</div>
                </Td>
                <Td>{STORY_CASE_TYPES.find((t) => t.key === c.case_type)?.label}</Td>
                <Td className="text-right tabular-nums">{c.sort_order}</Td>
                <Td>
                  <StatusBadge status={c.status} publishAt={c.publish_at} />
                </Td>
                <Td className="text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(c.updated_at)}</Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={6} />
          )}
        </tbody>
      </DataTable>
    </>
  )
}
