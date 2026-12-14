import Link from "next/link"

import { AdminPageHeader, DataTable, EmptyRow, firstParam, formatDateTime, ListFilter, NewButton, sanitizeSearch, Td, Th } from "@/components/admin/page-parts"
import { StatusBadge } from "@/components/admin/status-badge"
import { CONTENT_STATUSES, toOptions } from "@/lib/constants/admin"
import { IDENTITIES } from "@/lib/constants/game"
import { createClient } from "@/lib/supabase/server"
import type { ContentStatus } from "@/types/database"

export default async function AdminMotivesPage({ searchParams }: PageProps<"/admin/motives">) {
  const sp = await searchParams
  const q = sanitizeSearch(sp.q)
  const status = firstParam(sp.status) as ContentStatus | undefined
  const supabase = await createClient()
  let query = supabase
    .from("motives")
    .select("id, slug, name_ko, rarity, identity, is_signature, obtain_source, status, publish_at, updated_at")
    .order("updated_at", { ascending: false })
    .limit(300)
  if (q) query = query.or(`name_ko.ilike.*${q}*,slug.ilike.*${q}*,name_en.ilike.*${q}*,aliases.cs.{${q}}`)
  if (status) query = query.eq("status", status)
  const { data, error } = await query

  return (
    <>
      <AdminPageHeader title="동기 카드" description="무기 마스터 · 신분 6종 매칭 기준" action={<NewButton href="/admin/motives/new" />} />
      <ListFilter q={q} status={status} statusOptions={toOptions(CONTENT_STATUSES)} />
      {error ? <p className="text-destructive mb-2 text-sm">{error.message}</p> : null}
      <DataTable>
        <thead>
          <tr>
            <Th>이름</Th>
            <Th>등급</Th>
            <Th>신분</Th>
            <Th>전무</Th>
            <Th>획득처</Th>
            <Th>상태</Th>
            <Th>수정</Th>
          </tr>
        </thead>
        <tbody>
          {data?.length ? (
            data.map((m) => (
              <tr key={m.id} className="hover:bg-muted/50">
                <Td>
                  <Link href={`/admin/motives/${m.id}`} className="hover:text-primary font-medium">
                    {m.name_ko}
                  </Link>
                  <div className="text-muted-foreground font-mono text-xs">{m.slug}</div>
                </Td>
                <Td className="tabular-nums">★{m.rarity}</Td>
                <Td>{IDENTITIES.find((i) => i.key === m.identity)?.label}</Td>
                <Td>{m.is_signature ? "✓" : ""}</Td>
                <Td className="text-xs">{m.obtain_source}</Td>
                <Td>
                  <StatusBadge status={m.status} publishAt={m.publish_at} />
                </Td>
                <Td className="text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(m.updated_at)}</Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={7} />
          )}
        </tbody>
      </DataTable>
    </>
  )
}
