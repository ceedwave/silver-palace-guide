import Link from "next/link"

import { AdminPageHeader, DataTable, EmptyRow, firstParam, formatDateTime, ListFilter, NewButton, sanitizeSearch, Td, Th } from "@/components/admin/page-parts"
import { StatusBadge } from "@/components/admin/status-badge"
import { ElementBadge } from "@/components/element-badge"
import { CONTENT_STATUSES, PARTY_TIERS, toOptions } from "@/lib/constants/admin"
import { createClient } from "@/lib/supabase/server"
import type { ContentStatus } from "@/types/database"

export default async function AdminPartiesPage({ searchParams }: PageProps<"/admin/parties">) {
  const sp = await searchParams
  const q = sanitizeSearch(sp.q)
  const status = firstParam(sp.status) as ContentStatus | undefined
  const supabase = await createClient()
  let query = supabase
    .from("party_presets")
    .select("id, slug, title, tier_type, main_element, catalyst_plan, members, status, publish_at, updated_at")
    .order("updated_at", { ascending: false })
    .limit(200)
  if (q) query = query.or(`title.ilike.*${q}*,slug.ilike.*${q}*`)
  if (status) query = query.eq("status", status)
  const { data, error } = await query

  return (
    <>
      <AdminPageHeader title="파티 프리셋" description="고점/대체/가성비 파티 · 촉매 14코스트 · 퀵스왑 사이클" action={<NewButton href="/admin/parties/new" />} />
      <ListFilter q={q} status={status} statusOptions={toOptions(CONTENT_STATUSES)} />
      {error ? <p className="text-destructive mb-2 text-sm">{error.message}</p> : null}
      <DataTable>
        <thead>
          <tr>
            <Th>제목</Th>
            <Th>분류</Th>
            <Th>속성</Th>
            <Th className="text-right">멤버</Th>
            <Th className="text-right">촉매 코스트</Th>
            <Th>상태</Th>
            <Th>수정</Th>
          </tr>
        </thead>
        <tbody>
          {data?.length ? (
            data.map((p) => {
              const total = (p.catalyst_plan as { total_cost?: number } | null)?.total_cost ?? 0
              return (
                <tr key={p.id} className="hover:bg-muted/50">
                  <Td>
                    <Link href={`/admin/parties/${p.id}`} className="hover:text-primary font-medium">
                      {p.title}
                    </Link>
                    <div className="text-muted-foreground font-mono text-xs">{p.slug}</div>
                  </Td>
                  <Td>{PARTY_TIERS.find((t) => t.key === p.tier_type)?.label}</Td>
                  <Td>{p.main_element ? <ElementBadge element={p.main_element} /> : "—"}</Td>
                  <Td className="text-right tabular-nums">{Array.isArray(p.members) ? p.members.length : 0}</Td>
                  <Td className="text-right tabular-nums">{total} / 14</Td>
                  <Td>
                    <StatusBadge status={p.status} publishAt={p.publish_at} />
                  </Td>
                  <Td className="text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(p.updated_at)}</Td>
                </tr>
              )
            })
          ) : (
            <EmptyRow colSpan={7} />
          )}
        </tbody>
      </DataTable>
    </>
  )
}
