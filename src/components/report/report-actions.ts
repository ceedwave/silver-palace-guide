"use server"

import { createHash } from "node:crypto"

import { cookies } from "next/headers"
import { z } from "zod"

import { zodFail, type ActionResult } from "@/lib/admin/action-result"
import { isSupabaseConfigured } from "@/lib/env"
import { createClient } from "@/lib/supabase/server"
import { uuid } from "@/lib/validators/common"

const COOLDOWN_SEC = 60
const COOKIE = "sp_report"

const reportSchema = z.object({
  entity_type: z.enum(["character", "motive", "party", "code", "guide"]),
  entity_id: uuid.nullish(),
  message: z.string().trim().min(10, "10자 이상 입력해 주세요.").max(1000, "1000자 이내로 입력해 주세요."),
  /** 허니팟 — 사람은 비워 둔다 */
  website: z.string().max(0).optional(),
})

/** 비로그인/로그인 공통 오류·개선 제보. INSERT만 허용(RLS)이므로 `.select()`를 붙이지 않는다. */
export async function submitIssueReport(input: unknown): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(input)
  if (!parsed.success) {
    // 허니팟이 채워진 경우는 봇으로 보고 조용히 성공 처리
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return { ok: true }
    return zodFail(parsed.error)
  }
  if (!isSupabaseConfigured()) return { ok: false, error: "서비스가 아직 준비되지 않았습니다." }

  const { entity_type, entity_id, message } = parsed.data
  const hash = createHash("sha256").update(`${entity_type}|${entity_id ?? ""}|${message}`).digest("hex").slice(0, 16)

  const jar = await cookies()
  const last = jar.get(COOKIE)?.value // "<unixSec>.<hash>"
  if (last) {
    const [ts, h] = last.split(".")
    if (h === hash) return { ok: false, error: "이미 접수된 제보입니다. 감사합니다!" }
    if (Date.now() / 1000 - Number(ts) < COOLDOWN_SEC) {
      return { ok: false, error: "잠시 후 다시 제보해 주세요. (1분에 1건)" }
    }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { error } = await supabase
    .from("issue_reports")
    .insert({ entity_type, entity_id: entity_id ?? null, message, user_id: user?.id ?? null })
  if (error) return { ok: false, error: "제보 접수에 실패했습니다. 잠시 후 다시 시도해 주세요." }

  jar.set(COOKIE, `${Math.floor(Date.now() / 1000)}.${hash}`, {
    maxAge: 3600,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  })
  return { ok: true }
}
