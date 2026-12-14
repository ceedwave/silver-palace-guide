import Link from "next/link"

import { ElementBadge } from "@/components/element-badge"
import { StatusBadge } from "@/components/admin/status-badge"
import {
  AdminPageHeader,
  DataTable,
  EmptyRow,
  firstParam,
  formatDateTime,
  ListFilter,
  NewButton,
  sanitizeSearch,
  Td,
  Th,
} from "@/components/admin/page-parts"
import { COMBAT_ROLES, IDENTITIES } from "@/lib/constants/game"
import { CONTENT_STATUSES, toOptions } from "@/lib/constants/admin"
import { createClient } from "@/lib/supabase/server"
import type { ContentStatus } from "@/types/database"

export default async function AdminCharactersPage({ searchParams }: PageProps<"/admin/characters">) {
  const sp = await searchParams
  const q = sanitizeSearch(sp.q)
  const status = firstParam(sp.status) as ContentStatus | undefined

  const supabase = await createClient()
  let query = supabase
    .from("characters")
    .select("id, slug, name_ko, rarity, element, role, identity, status, publish_at, patch_version, updated_at")
    .order("updated_at", { ascending: false })
    .limit(200)
  if (q) query = query.or(`name_ko.ilike.*${q}*,slug.ilike.*${q}*,name_en.ilike.*${q}*,aliases.cs.{${q}}`)
  if (status) query = query.eq("status", status)
  const { data, error } = await query

  return (
    <>
      <AdminPageHeader title="캐릭터" description="캐릭터 마스터 · 동기 카드/장비 추천 · 육성 재화 매핑" action={<NewButton href="/admin/characters/new" />} />
      <ListFilter q={q} status={status} statusOptions={toOptions(CONTENT_STATUSES)} />
      {error ? <p className="text-destructive mb-2 text-sm">{error.message}</p> : null}
      <DataTable>
        <thead>
          <tr>
            <Th>이름</Th>
            <Th>등급</Th>
            <Th>속성</Th>
            <Th>역할</Th>
            <Th>신분</Th>
            <Th>상태</Th>
            <Th>패치</Th>
            <Th>수정</Th>
          </tr>
        </thead>
        <tbody>
          {data?.length ? (
            data.map((c) => (
              <tr key={c.id} className="hover:bg-muted/50">
                <Td>
                  <Link href={`/admin/characters/${c.id}`} className="hover:text-primary font-medium">
                    {c.name_ko}
                  </Link>
                  <div className="text-muted-foreground font-mono text-xs">{c.slug}</div>
                </Td>
                <Td className="tabular-nums">★{c.rarity}</Td>
                <Td>
                  <ElementBadge element={c.element} />
                </Td>
                <Td>{COMBAT_ROLES.find((r) => r.key === c.role)?.label}</Td>
                <Td>{IDENTITIES.find((r) => r.key === c.identity)?.label}</Td>
                <Td>
                  <StatusBadge status={c.status} publishAt={c.publish_at} />
                </Td>
                <Td className="tabular-nums">{c.patch_version}</Td>
                <Td className="text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(c.updated_at)}</Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={8} />
          )}
        </tbody>
      </DataTable>
    </>
  )
}
