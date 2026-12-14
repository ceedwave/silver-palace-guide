import "server-only"

import { updateTag } from "next/cache"
import { unstable_rethrow } from "next/navigation"
import type { z } from "zod"

import { pgErrorMessage, zodFail, type ActionResult } from "@/lib/admin/action-result"
import { AdminAuthError, requireAdmin } from "@/lib/admin/guard"

type AdminContext = Awaited<ReturnType<typeof requireAdmin>>

type PgError = { code?: string; message?: string; details?: string | null; hint?: string | null }

export class DbError extends Error {
  constructor(readonly pg: PgError) {
    super(pg.message ?? "DB error")
    this.name = "DbError"
  }
}

/** Supabase 응답에서 error를 DbError로 승격하고, data가 없으면(RLS 차단 포함) PGRST116으로 처리 */
export function unwrap<T>(result: { data: T; error: PgError | null }): NonNullable<T> {
  if (result.error) throw new DbError(result.error)
  if (result.data === null || result.data === undefined) throw new DbError({ code: "PGRST116", message: "대상을 찾을 수 없거나 권한이 없습니다." })
  return result.data as NonNullable<T>
}

/**
 * 모든 어드민 쓰기 Server Action의 공통 파이프라인:
 * requireAdmin(세션 role + DB is_admin()) → Zod 검증 → 핸들러(RLS 클라이언트로 쓰기) → 에러 한국어 매핑
 */
export async function runAdminMutation<S extends z.ZodType, R = undefined>(
  schema: S,
  input: unknown,
  handler: (ctx: AdminContext, data: z.output<S>) => Promise<ActionResult<R>>,
): Promise<ActionResult<R>> {
  let ctx: AdminContext
  try {
    ctx = await requireAdmin()
  } catch (error) {
    if (error instanceof AdminAuthError) return { ok: false, error: error.message }
    throw error
  }

  const parsed = schema.safeParse(input)
  if (!parsed.success) return zodFail(parsed.error)

  try {
    return await handler(ctx, parsed.data)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof DbError) return { ok: false, error: pgErrorMessage(error.pg) }
    if (error instanceof Error) return { ok: false, error: error.message }
    return { ok: false, error: "알 수 없는 오류가 발생했습니다." }
  }
}

/** 어드민 저장 직후 캐시 즉시 만료 (read-your-own-writes, 현재 라우트도 재렌더) */
export function invalidateTags(tags: Iterable<string>) {
  for (const tag of new Set(tags)) updateTag(tag)
}
