"use client"

import { Download, FileUp, Loader2 } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { BACKUP_FORMAT, BACKUP_VERSION, MASTER_TABLES, TABLE_LABELS, type MasterTable } from "@/lib/validators/backup"

import { applyImport, previewImport, type ImportReport } from "./actions"

export function ExportPanel() {
  const [selected, setSelected] = useState<Set<MasterTable>>(new Set(MASTER_TABLES))
  const all = selected.size === MASTER_TABLES.length
  const href = all ? "/admin/import-export/export" : `/admin/import-export/export?tables=${[...selected].join(",")}`

  return (
    <section className="bg-card rounded-xl border p-5">
      <h2 className="mb-1 text-base font-semibold">백업 다운로드 (익스포트)</h2>
      <p className="text-muted-foreground mb-3 text-xs">
        포맷 <code>{BACKUP_FORMAT}</code> v{BACKUP_VERSION} · 그대로 임포트에 사용할 수 있습니다.
      </p>
      <div className="mb-3 flex items-center gap-2 text-xs">
        <button type="button" className="text-primary hover:underline" onClick={() => setSelected(new Set(MASTER_TABLES))}>
          전체 선택
        </button>
        <button type="button" className="text-primary hover:underline" onClick={() => setSelected(new Set())}>
          선택 해제
        </button>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-1">
        {MASTER_TABLES.map((t) => (
          <label key={t} className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm">
            <input
              type="checkbox"
              className="accent-primary"
              checked={selected.has(t)}
              onChange={() => {
                const next = new Set(selected)
                if (next.has(t)) next.delete(t)
                else next.add(t)
                setSelected(next)
              }}
            />
            {TABLE_LABELS[t]}
          </label>
        ))}
      </div>
      <Button asChild disabled={!selected.size}>
        <a href={selected.size ? href : undefined} download>
          <Download />
          JSON 다운로드
        </a>
      </Button>
    </section>
  )
}

export function ImportPanel() {
  const [payload, setPayload] = useState<unknown>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [report, setReport] = useState<ImportReport | null>(null)
  const [pending, startTransition] = useTransition()

  async function onFile(file: File) {
    setReport(null)
    setPayload(null)
    setFileName(file.name)
    if (file.size > 9 * 1024 * 1024) {
      toast.error("파일이 너무 큽니다. (최대 9MB — 테이블별로 나눠 주세요)")
      return
    }
    let json: unknown
    try {
      json = JSON.parse(await file.text())
    } catch {
      toast.error("JSON 파싱에 실패했습니다.")
      return
    }
    setPayload(json)
    startTransition(async () => {
      const result = await previewImport(json)
      if (!result.ok) toast.error(result.error)
      else if (result.data) setReport(result.data)
    })
  }

  function apply() {
    startTransition(async () => {
      const result = await applyImport(payload)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      if (result.data) setReport(result.data)
      const total = Object.values(result.data?.applied ?? {}).reduce((a, b) => a + (b ?? 0), 0)
      toast.success(`임포트 완료: ${total.toLocaleString()}행 반영 · 캐시 갱신됨`)
    })
  }

  return (
    <section className="bg-card rounded-xl border p-5">
      <h2 className="mb-1 text-base font-semibold">일괄 임포트</h2>
      <p className="text-muted-foreground mb-3 text-xs">
        파일 선택 시 <b>미리보기(Dry-run)</b>로 검증만 수행합니다. <code>id</code>가 있으면 id 기준, 없으면 slug/code 등 자연키 기준 Upsert. 분기 노드는 2-pass로 부모 연결을 복원합니다.
      </p>
      <label className="hover:bg-muted/60 mb-4 flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-sm">
        <FileUp className="text-muted-foreground size-6" />
        <span>{fileName ?? "JSON 파일 선택"}</span>
        <input
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void onFile(f)
            e.target.value = ""
          }}
        />
      </label>

      {pending && !report ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" /> 검증 중…
        </p>
      ) : null}

      {report ? (
        <>
          <table className="mb-3 w-full text-sm">
            <thead>
              <tr className="text-muted-foreground text-xs">
                <th className="py-1 text-left font-medium">테이블</th>
                <th className="py-1 text-right font-medium">행</th>
                <th className="py-1 text-right font-medium">유효</th>
                <th className="py-1 text-right font-medium">반영</th>
              </tr>
            </thead>
            <tbody>
              {report.tables.map((t) => (
                <tr key={t.table} className="border-t align-top">
                  <td className="py-1.5">
                    {TABLE_LABELS[t.table]}
                    {t.errors.length ? (
                      <ul className="text-destructive mt-1 text-xs">
                        {t.errors.slice(0, 5).map((e, i) => (
                          <li key={i}>
                            {e.index >= 0 ? `#${e.index}: ` : ""}
                            {e.message}
                          </li>
                        ))}
                        {t.errors.length > 5 ? <li>외 {t.errors.length - 5}건…</li> : null}
                      </ul>
                    ) : null}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{t.total}</td>
                  <td className={cn("py-1.5 text-right tabular-nums", t.errors.length && "text-destructive")}>{t.valid}</td>
                  <td className="py-1.5 text-right tabular-nums">{report.applied?.[t.table] ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {report.blocking ? (
            <p className="text-destructive mb-3 text-sm">검증 오류 {report.blocking}건 — 수정 후 다시 선택해 주세요.</p>
          ) : report.applied ? (
            <p className="mb-3 text-sm text-emerald-600">반영 완료.</p>
          ) : (
            <p className="text-muted-foreground mb-3 text-xs">⚠ 테이블 단위로 순차 반영됩니다. 중간 실패 시 앞선 테이블은 이미 반영된 상태이니 먼저 백업을 받아 두세요.</p>
          )}
          <Button type="button" onClick={apply} disabled={pending || report.blocking > 0 || !!report.applied}>
            {pending ? <Loader2 className="animate-spin" /> : null}
            임포트 적용
          </Button>
        </>
      ) : null}
    </section>
  )
}
