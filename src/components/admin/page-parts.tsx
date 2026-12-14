import Link from "next/link"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function AdminPageHeader({
  title,
  description,
  action,
  back,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  back?: { href: string; label: string }
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1">
        {back ? (
          <Link href={back.href} className="text-muted-foreground hover:text-foreground mb-1 inline-block text-xs">
            ← {back.label}
          </Link>
        ) : null}
        <h1 className="truncate text-2xl font-bold tracking-tight">{title}</h1>
        {description ? <p className="text-muted-foreground mt-1 text-sm">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function NewButton({ href, children = "새로 만들기" }: { href: string; children?: React.ReactNode }) {
  return (
    <Button asChild>
      <Link href={href}>+ {children}</Link>
    </Button>
  )
}

/** GET 폼 기반 목록 필터 (q, status) — JS 없이도 동작 */
export function ListFilter({
  q,
  status,
  statusOptions,
  extra,
}: {
  q?: string
  status?: string
  statusOptions?: { value: string; label: string }[]
  extra?: React.ReactNode
}) {
  return (
    <form className="mb-4 flex flex-wrap gap-2" role="search">
      <input
        name="q"
        defaultValue={q}
        placeholder="이름·slug·별칭 검색"
        className="border-input dark:bg-input/30 h-8 min-w-48 flex-1 rounded-lg border bg-transparent px-2.5 text-sm outline-none"
      />
      {statusOptions ? (
        <select
          name="status"
          defaultValue={status ?? ""}
          className="border-input dark:bg-input/30 h-8 rounded-lg border bg-transparent px-2 text-sm"
        >
          <option value="">전체 상태</option>
          {statusOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : null}
      {extra}
      <Button type="submit" variant="outline" size="sm" className="h-8">
        필터
      </Button>
    </form>
  )
}

export function DataTable({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bg-card overflow-x-auto rounded-xl border", className)}>
      <table className="w-full text-sm">{children}</table>
    </div>
  )
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn("text-muted-foreground border-b px-3 py-2 text-left text-xs font-medium whitespace-nowrap", className)}>{children}</th>
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cn("border-b px-3 py-2 align-middle", className)}>{children}</td>
}

export function EmptyRow({ colSpan, children = "데이터가 없습니다." }: { colSpan: number; children?: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="text-muted-foreground px-3 py-10 text-center text-sm">
        {children}
      </td>
    </tr>
  )
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Seoul" })
}

/** PostgREST `or` 필터용 검색어 이스케이프 (콤마·괄호 제거) */
export function sanitizeSearch(q: string | string[] | undefined): string {
  const v = Array.isArray(q) ? q[0] : q
  return (v ?? "").replace(/[,(){}"*%\\]/g, " ").trim().slice(0, 50)
}

export function firstParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v
}

/** 서버 컴포넌트용 요청 시각(ms) — 데이터 조회 이후 1회 계산해 클라이언트 컴포넌트에 props로 전달 */
export function requestTime(): number {
  return Date.now()
}
