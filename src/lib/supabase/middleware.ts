import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { getSupabasePublicEnv } from "@/lib/env"
import type { Database } from "@/types/database"

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/")
}

function redirectWithCookies(request: NextRequest, from: NextResponse, pathname: string, next?: string) {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  url.search = ""
  if (next) url.searchParams.set("next", next)
  const redirect = NextResponse.redirect(url)
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}

/**
 * proxy.ts에서 호출: Supabase 세션 쿠키 갱신 + `/admin/*` 1차 인가.
 * - 공개 페이지(`/my` 포함)는 로그인 여부와 무관하게 통과시킨다.
 * - `/admin/*`은 Fail-Closed: env 미설정·조회 실패·비관리자 모두 차단한다.
 *   (2차 방어선은 admin layout의 서버 재확인과 DB RLS `is_admin()`)
 */
export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl
  const adminRoute = isAdminPath(pathname)
  const env = getSupabasePublicEnv()

  let response = NextResponse.next({ request })

  if (!env) {
    return adminRoute ? redirectWithCookies(request, response, "/login", pathname) : response
  }

  const supabase = createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  try {
    // getClaims()는 JWT 서명을 검증하며 필요 시 토큰을 갱신한다. 이 호출과 createServerClient 사이에 다른 로직을 두지 않는다.
    const { data } = await supabase.auth.getClaims()
    const userId = data?.claims?.sub

    if (!adminRoute) return response

    if (!userId) return redirectWithCookies(request, response, "/login", pathname)

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle()

    if (error || profile?.role !== "admin") {
      return redirectWithCookies(request, response, "/")
    }
    return response
  } catch {
    return adminRoute ? redirectWithCookies(request, response, "/login", pathname) : response
  }
}
