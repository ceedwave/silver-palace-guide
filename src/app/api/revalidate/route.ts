import { revalidateTag } from "next/cache"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { checkSecret, extractSecret } from "@/lib/automation/secret"
import { isAllowedTag } from "@/lib/cache-tags"

/**
 * On-demand ISR 캐시 무효화 웹훅 (Phase 5 크론 · 외부 자동화용)
 *
 *   curl -X POST https://<도메인>/api/revalidate \
 *     -H "Authorization: Bearer $REVALIDATE_SECRET" -H "Content-Type: application/json" \
 *     -d '{"tags":["characters","character:cinderella"]}'
 *
 * 어드민 화면 저장은 Server Action의 updateTag로 처리되므로 이 엔드포인트를 거치지 않는다.
 */

const bodySchema = z.object({
  tags: z.array(z.string().min(1).max(256)).min(1).max(50),
})

export async function POST(request: NextRequest) {
  const check = checkSecret(process.env.REVALIDATE_SECRET, extractSecret(request.headers, "x-revalidate-secret"))
  if (check === "unconfigured") {
    return NextResponse.json({ error: "REVALIDATE_SECRET이 설정되지 않았습니다." }, { status: 503 })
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
    return NextResponse.json({ error: "tags 배열(1~50개)이 필요합니다." }, { status: 400 })
  }

  const tags = [...new Set(parsed.data.tags)]
  const rejected = tags.filter((t) => !isAllowedTag(t))
  if (rejected.length) {
    return NextResponse.json({ error: "허용되지 않은 태그가 포함되어 있습니다.", rejected }, { status: 400 })
  }

  // 웹훅 경로에서는 즉시 만료(다음 요청이 블로킹 재검증)
  for (const tag of tags) revalidateTag(tag, { expire: 0 })

  return NextResponse.json({ revalidated: true, tags, now: Date.now() })
}
