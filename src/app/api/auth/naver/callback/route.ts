import { connection, NextResponse, type NextRequest } from "next/server"

import { getSiteUrl, isSupabaseConfigured, safeNextPath } from "@/lib/env"
import {
  exchangeNaverCode,
  fetchNaverProfile,
  getNaverConfig,
  NAVER_STATE_COOKIE,
  naverSyntheticEmail,
} from "@/lib/naver"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

/**
 * Naver OAuth 콜백 → Supabase Auth 세션 통합.
 * 1) state 검증 → 토큰 교환 → 프로필 조회
 * 2) 기존 유저는 profiles.naver_id로만 조회 (이메일 기반 매칭 금지)
 * 3) 신규 유저는 합성 이메일 + email_confirm으로 auth.users 생성 (트리거가 profiles 생성)
 * 4) admin.generateLink(magiclink)의 hashed_token을 verifyOtp로 교환해 세션 쿠키 발급
 */
export async function GET(request: NextRequest) {
  // env 체크에서 조기 반환해도 빌드 시 정적 리다이렉트로 굳지 않도록 항상 요청 시점에 실행
  await connection()
  const origin = getSiteUrl() ?? request.nextUrl.origin
  const fail = (reason: string) => {
    const res = NextResponse.redirect(new URL(`/login?error=naver_${reason}`, origin))
    res.cookies.delete({ name: NAVER_STATE_COOKIE, path: "/api/auth/naver" })
    return res
  }

  const config = getNaverConfig()
  if (!config || !isSupabaseConfigured()) return fail("config")

  const code = request.nextUrl.searchParams.get("code")
  const state = request.nextUrl.searchParams.get("state")
  const saved = parseStateCookie(request.cookies.get(NAVER_STATE_COOKIE)?.value)
  if (!code || !state || !saved || saved.state !== state) return fail("state")

  try {
    const accessToken = await exchangeNaverCode({ ...config, code, state })
    if (!accessToken) return fail("token")

    const naver = await fetchNaverProfile(accessToken)
    if (!naver) return fail("profile")

    const admin = createAdminClient()
    const displayName = naver.nickname ?? naver.name ?? null
    const avatarUrl = naver.profile_image ?? null

    const { data: existing, error: lookupError } = await admin
      .from("profiles")
      .select("id")
      .eq("naver_id", naver.id)
      .maybeSingle()
    if (lookupError) return fail("lookup")

    let email: string
    if (existing) {
      const { data, error } = await admin.auth.admin.getUserById(existing.id)
      if (error || !data.user?.email) return fail("lookup")
      email = data.user.email
    } else {
      email = naverSyntheticEmail(naver.id)
      const { data, error } = await admin.auth.admin.createUser({
        email,
        email_confirm: true,
        // app_metadata는 service role만 쓸 수 있으므로 트리거가 신뢰하고 profiles.naver_id에 반영한다.
        app_metadata: { auth_provider: "naver", naver_id: naver.id },
        user_metadata: { display_name: displayName, avatar_url: avatarUrl },
      })
      if (error || !data.user) return fail("create")

      // 트리거 누락 대비 보정 (service role → role 잠금 트리거 대상 아님)
      await admin
        .from("profiles")
        .update({ auth_provider: "naver", naver_id: naver.id })
        .eq("id", data.user.id)
    }

    const { data: link, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
    })
    if (linkError || !link.properties?.hashed_token) return fail("session")

    const supabase = await createClient()
    const { error: verifyError } = await supabase.auth.verifyOtp({
      type: "magiclink",
      token_hash: link.properties.hashed_token,
    })
    if (verifyError) return fail("session")

    const res = NextResponse.redirect(new URL(saved.next, origin))
    res.cookies.delete({ name: NAVER_STATE_COOKIE, path: "/api/auth/naver" })
    return res
  } catch {
    return fail("unknown")
  }
}

function parseStateCookie(raw: string | undefined): { state: string; next: string } | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as { state?: unknown; next?: unknown }
    if (typeof parsed.state !== "string") return null
    return { state: parsed.state, next: safeNextPath(parsed.next) }
  } catch {
    return null
  }
}
