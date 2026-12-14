import Link from "next/link"

import { AdminPageHeader, DataTable, EmptyRow, firstParam, ListFilter, NewButton, sanitizeSearch, Td, Th } from "@/components/admin/page-parts"
import { MATERIAL_CATEGORY_LABELS, WEEKDAYS } from "@/lib/constants/admin"
import { createClient } from "@/lib/supabase/server"

export default async function AdminMaterialsPage({ searchParams }: PageProps<"/admin/materials">) {
  const sp = await searchParams
  const q = sanitizeSearch(sp.q)
  const category = firstParam(sp.category)
  const supabase = await createClient()
  let query = supabase.from("materials").select("*").order("category").order("rarity", { ascending: false }).order("name_ko").limit(500)
  if (q) query = query.or(`name_ko.ilike.*${q}*,slug.ilike.*${q}*,aliases.cs.{${q}}`)
  if (category) query = query.eq("category", category)
  const { data, error } = await query
  const catLabel = (k: string) => MATERIAL_CATEGORY_LABELS.find((c) => c.key === k)?.label ?? k

  return (
    <>
      <AdminPageHeader title="육성 재화" description="재화 마스터 · 파밍처 · 활력 정보" action={<NewButton href="/admin/materials/new" />} />
      <ListFilter
        q={q}
        extra={
          <select name="category" defaultValue={category ?? ""} className="border-input dark:bg-input/30 h-8 rounded-lg border bg-transparent px-2 text-sm">
            <option value="">전체 카테고리</option>
            {MATERIAL_CATEGORY_LABELS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        }
      />
      {error ? <p className="text-destructive mb-2 text-sm">{error.message}</p> : null}
      <DataTable>
        <thead>
          <tr>
            <Th>이름</Th>
            <Th>카테고리</Th>
            <Th>등급</Th>
            <Th>파밍처</Th>
            <Th className="text-right">활력</Th>
            <Th className="text-right">평균 드랍</Th>
            <Th>요일</Th>
          </tr>
        </thead>
        <tbody>
          {data?.length ? (
            data.map((m) => (
              <tr key={m.id} className="hover:bg-muted/50">
                <Td>
                  <Link href={`/admin/materials/${m.id}`} className="hover:text-primary font-medium">
                    {m.name_ko}
                  </Link>
                  <div className="text-muted-foreground font-mono text-xs">{m.slug}</div>
                </Td>
                <Td>{catLabel(m.category)}</Td>
                <Td className="tabular-nums">★{m.rarity}</Td>
                <Td className="text-xs">{m.farm_location}</Td>
                <Td className="text-right tabular-nums">{m.stamina_cost ?? "—"}</Td>
                <Td className="text-right tabular-nums">{m.avg_drop_per_run ?? "—"}</Td>
                <Td className="text-xs">{m.open_days?.length ? m.open_days.map((d) => WEEKDAYS.find((w) => w.key === d)?.label).join("") : "상시"}</Td>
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
