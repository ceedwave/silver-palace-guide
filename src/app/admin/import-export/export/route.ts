import { connection, NextResponse, type NextRequest } from "next/server"

import { AdminAuthError, requireAdmin } from "@/lib/admin/guard"
import { BACKUP_FORMAT, BACKUP_VERSION, MASTER_TABLES, type MasterTable } from "@/lib/validators/backup"

const PAGE = 1000

/** 마스터 데이터 JSON 백업 다운로드 — GET /admin/import-export/export?tables=characters,motives */
export async function GET(request: NextRequest) {
  await connection()
  let supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"]
  try {
    ;({ supabase } = await requireAdmin())
  } catch (error) {
    if (error instanceof AdminAuthError) return NextResponse.json({ error: error.message }, { status: error.status })
    throw error
  }

  const requested = request.nextUrl.searchParams.get("tables")?.split(",").filter(Boolean)
  const tables = requested?.length ? MASTER_TABLES.filter((t) => requested.includes(t)) : [...MASTER_TABLES]

  const out: Partial<Record<MasterTable, unknown[]>> = {}
  for (const table of tables) {
    const rows: unknown[] = []
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .order("id" as never)
        .range(from, from + PAGE - 1)
      if (error) return NextResponse.json({ error: `[${table}] ${error.message}` }, { status: 500 })
      rows.push(...(data ?? []))
      if (!data || data.length < PAGE) break
    }
    out[table] = rows
  }

  const exportedAt = new Date().toISOString()
  const body = JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, exported_at: exportedAt, tables: out }, null, 2)
  const filename = `silver-palace-backup-${exportedAt.slice(0, 19).replace(/[:T]/g, "-")}.json`
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
