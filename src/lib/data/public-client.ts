import "server-only"

import { createClient } from "@supabase/supabase-js"

import { getSupabasePublicEnv } from "@/lib/env"
import type { Database } from "@/types/database"

/**
 * 공개 마스터 데이터 조회 전용 클라이언트 — 쿠키·세션을 읽지 않으므로 `"use cache"` 안에서 사용할 수 있다.
 * (RLS는 anon 기준: published + publish_at <= now()만 조회됨)
 */
export function createPublicClient() {
  const env = getSupabasePublicEnv()
  if (!env) return null
  return createClient<Database>(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
