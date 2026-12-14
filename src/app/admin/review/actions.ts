"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import type { ActionResult } from "@/lib/admin/action-result"
import { DbError, invalidateTags, runAdminMutation, unwrap } from "@/lib/admin/mutation"
import { collectApprovalRows, tagsOf, writeApprovedRows, type ApprovalMode } from "@/lib/automation/apply"
import { parseTrackBPayload } from "@/lib/automation/payload"
import { uuid } from "@/lib/validators/common"

const approveSchema = z
  .object({
    id: uuid,
    mode: z.enum(["now", "scheduled"]),
    publish_at: z.iso.datetime({ offset: true }).optional(),
  })
  .refine((v) => v.mode === "now" || (v.publish_at && new Date(v.publish_at).getTime() > Date.now()), {
    path: ["publish_at"],
    message: "예약 공개 시각은 현재보다 미래여야 합니다.",
  })

const rejectSchema = z.object({ id: uuid, note: z.string().trim().max(500).nullish() })

/** 검수 대기 실행 한 건을 불러온다 (RLS 클라이언트 = 관리자 세션) */
async function loadPendingRun(supabase: Parameters<Parameters<typeof runAdminMutation>[2]>[0]["supabase"], id: string) {
  const run = unwrap(await supabase.from("automation_runs").select("*").eq("id", id).maybeSingle())
  if (run.status !== "pending_review") throw new Error("이미 처리되었거나 검수 대기 상태가 아닙니다.")
  return run
}

/** [승인 & 즉시 공개] / [예약 공개로 승인]: 대상 마스터 Upsert(published) → 캐시 무효화 → 실행 기록 success */
export async function approveRun(input: unknown): Promise<ActionResult<{ applied: number }>> {
  return runAdminMutation(approveSchema, input, async ({ supabase, user }, data) => {
    const run = await loadPendingRun(supabase, data.id)
    const mode: ApprovalMode = data.mode === "scheduled" ? { kind: "scheduled", publishAt: data.publish_at! } : { kind: "now" }

    const collected = collectApprovalRows(run.extracted_payload, mode)
    if (!collected) return { ok: false, error: "저장된 추출 결과를 해석할 수 없습니다. 실행 기록을 확인해 주세요." }
    if (collected.errors.length) return { ok: false, error: `재검증 실패 ${collected.errors.length}건: ${collected.errors[0]}` }
    const total = [...collected.rows.values()].reduce((n, l) => n + l.length, 0)
    if (total === 0) return { ok: false, error: "승인할 항목이 없습니다." }

    try {
      await writeApprovedRows(supabase, collected.rows)
    } catch (e) {
      const pg = (e as { pg?: { code?: string; message?: string } }).pg
      if (pg) throw new DbError({ ...pg, message: (e as Error).message })
      throw e
    } finally {
      // 일부만 반영되었더라도 캐시는 갱신
      invalidateTags(tagsOf(collected.rows))
    }

    const payload = parseTrackBPayload(run.extracted_payload)!
    const decision = { kind: data.mode === "now" ? "approved" : "scheduled", at: new Date().toISOString(), by: user.id, publish_at: data.publish_at ?? null }
    unwrap(
      await supabase
        .from("automation_runs")
        .update({ status: "success", extracted_payload: { ...payload, decision } as never })
        .eq("id", run.id)
        .eq("status", "pending_review")
        .select("id")
        .single(),
    )
    refresh()
    return { ok: true, id: run.id, data: { applied: total } }
  })
}

/** [반려]: 대상 반영 없이 처리 완료로 표시 (같은 소스 해시는 다시 알림되지 않는다) */
export async function rejectRun(input: unknown): Promise<ActionResult> {
  return runAdminMutation(rejectSchema, input, async ({ supabase, user }, { id, note }) => {
    const run = await loadPendingRun(supabase, id)
    const payload = parseTrackBPayload(run.extracted_payload)
    if (!payload) return { ok: false, error: "저장된 추출 결과를 해석할 수 없습니다." }
    const decision = { kind: "rejected", at: new Date().toISOString(), by: user.id, note: note ?? null }
    unwrap(
      await supabase
        .from("automation_runs")
        .update({ status: "success", extracted_payload: { ...payload, decision } as never })
        .eq("id", id)
        .eq("status", "pending_review")
        .select("id")
        .single(),
    )
    refresh()
    return { ok: true, id }
  })
}
