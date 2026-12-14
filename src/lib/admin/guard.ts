import "server-only"

import { getCurrentUser, type SessionUser } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"

export class AdminAuthError extends Error {
  constructor(
    message: string,
    readonly status: 401 | 403,
  ) {
    super(message)
    this.name = "AdminAuthError"
  }
}

/**
 * Server Action / Route Handler용 관리자 재확인.
 * 1) 세션 + profiles.role 확인 2) DB `is_admin()` RPC로 한 번 더 확인 (RLS와 동일한 판정 함수)
 * 이후 쓰기는 RLS 클라이언트로 수행하므로 DB 정책이 최종 방어선이 된다.
 */
export async function requireAdmin(): Promise<{
  supabase: Awaited<ReturnType<typeof createClient>>
  user: SessionUser
}> {
  const user = await getCurrentUser()
  if (!user) throw new AdminAuthError("로그인이 필요합니다.", 401)
  if (user.role !== "admin") throw new AdminAuthError("관리자 권한이 없습니다.", 403)

  const supabase = await createClient()
  const { data: isAdmin, error } = await supabase.rpc("is_admin")
  if (error || isAdmin !== true) throw new AdminAuthError("관리자 권한을 확인할 수 없습니다.", 403)

  return { supabase, user }
}
