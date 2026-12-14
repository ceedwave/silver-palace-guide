import "server-only"

import { createClient } from "@supabase/supabase-js"

import { getSupabasePublicEnv } from "@/lib/env"
import type { Database } from "@/types/database"

/**
 * Service Role 클라이언트 — RLS를 우회하므로 서버 전용 코드에서만 사용한다.
 * (Naver 계정 생성/세션 발급, 회원 탈퇴, 자동화 파이프라인)
 */
export function createAdminClient() {
  const env = getSupabasePublicEnv()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!env || !serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY 또는 Supabase URL이 설정되지 않았습니다.")
  }
  return createClient<Database>(env.url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
