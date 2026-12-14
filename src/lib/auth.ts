import "server-only"

import { cache } from "react"

import { isSupabaseConfigured } from "@/lib/env"
import { createClient } from "@/lib/supabase/server"
import type { UserRole } from "@/types/database"

export type SessionUser = {
  id: string
  email: string | null
  displayName: string | null
  avatarUrl: string | null
  provider: string
  role: UserRole
}

/**
 * 현재 로그인 사용자 (Data Access Layer).
 * 쿠키를 읽는 요청 시점 함수이므로 호출하는 컴포넌트는 반드시 <Suspense> 안에 둔다.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured()) return null

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name, avatar_url, auth_provider")
    .eq("id", user.id)
    .maybeSingle()

  return {
    id: user.id,
    email: user.email ?? null,
    displayName: profile?.display_name ?? null,
    avatarUrl: profile?.avatar_url ?? null,
    provider: profile?.auth_provider ?? "unknown",
    role: profile?.role ?? "user",
  }
})
