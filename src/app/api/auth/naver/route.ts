import { connection, NextResponse, type NextRequest } from "next/server"

import { getSiteUrl, safeNextPath } from "@/lib/env"
import { getNaverConfig, NAVER_STATE_COOKIE, naverRedirectUri } from "@/lib/naver"

/** Naver 로그인 시작: CSRF state 쿠키 발급 후 Naver 인가 페이지로 이동 */
export async function GET(request: NextRequest) {
  // env 체크에서 조기 반환해도 빌드 시 정적 리다이렉트로 굳지 않도록 항상 요청 시점에 실행
  await connection()
  const origin = getSiteUrl() ?? request.nextUrl.origin
  const config = getNaverConfig()
  if (!config) {
    return NextResponse.redirect(new URL("/login?error=naver_config", origin))
  }

  const state = crypto.randomUUID()
  const next = safeNextPath(request.nextUrl.searchParams.get("next"))

  const authorizeUrl = new URL("https://nid.naver.com/oauth2.0/authorize")
  authorizeUrl.searchParams.set("response_type", "code")
  authorizeUrl.searchParams.set("client_id", config.clientId)
  authorizeUrl.searchParams.set("redirect_uri", naverRedirectUri(origin))
  authorizeUrl.searchParams.set("state", state)

  const response = NextResponse.redirect(authorizeUrl)
  response.cookies.set(NAVER_STATE_COOKIE, JSON.stringify({ state, next }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/naver",
    maxAge: 60 * 10,
  })
  return response
}
