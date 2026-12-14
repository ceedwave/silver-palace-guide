"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"

import type { ActionResult } from "@/lib/admin/action-result"

/** Server Action 호출 + pending 상태 + 토스트 + 필드 에러 보관 */
export function useAdminAction() {
  const [pending, startTransition] = useTransition()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  function run<T>(
    action: () => Promise<ActionResult<T>>,
    opts: { success?: string; onSuccess?: (result: Extract<ActionResult<T>, { ok: true }>) => void } = {},
  ) {
    startTransition(async () => {
      try {
        const result = await action()
        if (result.ok) {
          setFieldErrors({})
          if (result.warning) toast.warning(result.warning)
          if (opts.success) toast.success(opts.success)
          opts.onSuccess?.(result)
        } else {
          setFieldErrors(result.fieldErrors ?? {})
          toast.error(result.error)
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "요청 처리 중 오류가 발생했습니다.")
      }
    })
  }

  const errorOf = (key: string) => fieldErrors[key]?.[0]

  return { pending, run, fieldErrors, errorOf, setFieldErrors }
}

/** 객체 폼 상태 헬퍼 */
export function useObjectState<T extends object>(initial: T) {
  const [values, setValues] = useState<T>(initial)
  const set = <K extends keyof T>(key: K, value: T[K]) => setValues((prev) => ({ ...prev, [key]: value }))
  return [values, set, setValues] as const
}
