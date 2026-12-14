import "server-only"

import { DbError, unwrap } from "@/lib/admin/mutation"
import type { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

type Client = Awaited<ReturnType<typeof createClient>>
export type TableName = keyof Database["public"]["Tables"]

/**
 * id 유무로 INSERT/UPDATE 분기 후 id 반환. (RLS 클라이언트 사용 — 비관리자는 DB에서 거부)
 * Zod 출력 타입과 수동 DB 타입 간 JSON 컬럼 차이를 흡수하기 위해 행은 느슨하게 받는다.
 */
export async function saveRow(client: Client, table: TableName, data: { id?: string } & Record<string, unknown>): Promise<string> {
  const { id, ...row } = data
  const query = client.from(table)
  if (id) {
    const res = await query.update(row as never).eq("id" as never, id as never).select("id").maybeSingle()
    if (res.error) throw new DbError(res.error)
    const updated = res.data as { id: string } | null
    if (!updated) throw new DbError({ code: "PGRST116", message: "대상을 찾을 수 없거나 권한이 없습니다." })
    return updated.id
  }
  const created = unwrap(await query.insert(row as never).select("id").single()) as { id: string }
  return created.id
}

export async function deleteRow(client: Client, table: TableName, id: string): Promise<void> {
  const res = await client.from(table).delete().eq("id" as never, id as never).select("id")
  const rows = unwrap(res) as unknown[] | null
  if (!rows?.length) throw new DbError({ code: "PGRST116", message: "삭제할 대상을 찾을 수 없거나 권한이 없습니다." })
}

/** slug 컬럼 조회 (slug 변경 시 이전 캐시 태그 무효화용) */
export async function getSlug(client: Client, table: "characters" | "party_presets" | "story_cases", id: string | undefined): Promise<string | null> {
  if (!id) return null
  const { data } = await client.from(table).select("slug").eq("id", id).maybeSingle()
  return (data as { slug: string } | null)?.slug ?? null
}
