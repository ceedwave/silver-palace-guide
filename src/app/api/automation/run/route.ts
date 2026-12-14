import { revalidateTag } from "next/cache"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { AUTOMATION_MODES, runAutomation } from "@/lib/automation/run"
import { checkSecret, extractSecret } from "@/lib/automation/secret"
import { createSupabaseStore } from "@/lib/automation/store"
import { getSiteUrl, isSupabaseConfigured } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * 자동화 실행 엔드포인트 (GitHub Actions 크론 / 수동 호출용)
 *
 *   curl -X POST https://<도메인>/api/automation/run \
 *     -H "Authorization: Bearer $AUTOMATION_SECRET" -H "Content-Type: application/json" \
 *     -d '{"mode":"scheduled"}'            # scheduled(트랙 A) | watch(트랙 B) | all
 *
 * 선택: "dryRun": true → DB·캐시·Discord에 아무것도 쓰지 않고 결과만 반환.
 * 모든 실행 결과는 automation_runs에 기록된다(Service Role, 서버 전용).
 */
export const maxDuration = 300

const bodySchema = z.object({
  mode: z.enum(AUTOMATION_MODES),
  dryRun: z.boolean().optional(),
})

export async function POST(request: NextRequest) {
  const check = checkSecret(process.env.AUTOMATION_SECRET, extractSecret(request.headers, "x-automation-secret"))
  if (check === "unconfigured") {
    return NextResponse.json({ error: "AUTOMATION_SECRET이 설정되지 않았습니다." }, { status: 503 })
  }
  if (check === "unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return NextResponse.json({ error: "JSON 본문이 필요합니다." }, { status: 400 })
  }
  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: `mode는 ${AUTOMATION_MODES.join(" | ")} 중 하나여야 합니다.` }, { status: 400 })
  }

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Supabase(Service Role)가 설정되지 않았습니다." }, { status: 503 })
  }

  const result = await runAutomation({
    mode: parsed.data.mode,
    dryRun: parsed.data.dryRun,
    store: createSupabaseStore(createAdminClient()),
    revalidate: (tag) => revalidateTag(tag, { expire: 0 }),
    siteUrl: getSiteUrl(),
  })

  const failed = [result.trackA, result.trackB].some((r) => r && !Array.isArray(r) && "error" in r)
  return NextResponse.json({ ok: !failed, ...result, now: Date.now() }, { status: failed ? 500 : 200 })
}
