/**
 * 환경변수 접근 헬퍼.
 * NEXT_PUBLIC_* 값은 빌드 시 인라인되므로 반드시 `process.env.X` 형태로 직접 참조한다.
 * Supabase 미설정 상태에서도 빌드·공개 페이지는 동작해야 하므로 throw 대신 null을 반환한다.
 */

export type SupabasePublicEnv = { url: string; anonKey: string }

export function getSupabasePublicEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) return null
  return { url, anonKey }
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicEnv() !== null
}

export function getSiteUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_SITE_URL
  return url ? url.replace(/\/+$/, "") : null
}

/** 로그인 후 이동 경로: 동일 출처 상대 경로만 허용 (오픈 리다이렉트 방지) */
export function safeNextPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || value.length === 0) return fallback
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback
  }
  return value
}
