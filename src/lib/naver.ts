import "server-only"

/**
 * Naver OAuth 2.0 (Supabase 비내장 프로바이더) 헬퍼.
 * https://developers.naver.com/docs/login/api/api.md
 */

export const NAVER_STATE_COOKIE = "naver_oauth_state"

export type NaverProfile = {
  id: string
  nickname?: string
  name?: string
  profile_image?: string
}

export function getNaverConfig() {
  const clientId = process.env.NAVER_CLIENT_ID
  const clientSecret = process.env.NAVER_CLIENT_SECRET
  if (!clientId || !clientSecret) return null
  return { clientId, clientSecret }
}

export function naverRedirectUri(origin: string) {
  return `${origin}/api/auth/naver/callback`
}

/**
 * Naver 사용자 전용 합성 이메일.
 * 실제 이메일을 쓰지 않으므로 Google/Discord 계정과 이메일 기준으로 섞이거나
 * 동일 이메일을 이용한 계정 탈취가 불가능하다. (조회는 항상 profiles.naver_id 기준)
 */
export function naverSyntheticEmail(naverId: string) {
  return `naver_${naverId}@naver.oauth.local`
}

/** 네이버 고유 식별자는 영숫자·`-`·`_`만 허용 (이메일 로컬파트 주입 방지) */
export function isValidNaverId(id: unknown): id is string {
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id)
}

export async function exchangeNaverCode(params: {
  clientId: string
  clientSecret: string
  code: string
  state: string
}): Promise<string | null> {
  const url = new URL("https://nid.naver.com/oauth2.0/token")
  url.searchParams.set("grant_type", "authorization_code")
  url.searchParams.set("client_id", params.clientId)
  url.searchParams.set("client_secret", params.clientSecret)
  url.searchParams.set("code", params.code)
  url.searchParams.set("state", params.state)

  const res = await fetch(url, { method: "POST", cache: "no-store" })
  if (!res.ok) return null
  const json = (await res.json()) as { access_token?: string; error?: string }
  return json.access_token ?? null
}

export async function fetchNaverProfile(accessToken: string): Promise<NaverProfile | null> {
  const res = await fetch("https://openapi.naver.com/v1/nid/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  })
  if (!res.ok) return null
  const json = (await res.json()) as { resultcode?: string; response?: NaverProfile }
  if (json.resultcode !== "00" || !json.response || !isValidNaverId(json.response.id)) return null
  return json.response
}
