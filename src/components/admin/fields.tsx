"use client"

import { Search, X } from "lucide-react"
import { useId, useMemo, useState } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

export function Field({
  label,
  hint,
  error,
  required,
  className,
  children,
  htmlFor,
}: {
  label: string
  hint?: React.ReactNode
  error?: string
  required?: boolean
  className?: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {required ? <span className="text-destructive ml-0.5">*</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="text-destructive text-xs">{error}</p>
      ) : hint ? (
        <p className="text-muted-foreground text-xs">{hint}</p>
      ) : null}
    </div>
  )
}

export function TextInput({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: string | null | undefined
  onChange: (value: string) => void
}) {
  return <Input value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props} />
}

export function TextArea({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Textarea>, "value" | "onChange"> & {
  value: string | null | undefined
  onChange: (value: string) => void
}) {
  return <Textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props} />
}

/** 숫자 입력 — 빈 값은 null */
export function NumberInput({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: number | null | undefined
  onChange: (value: number | null) => void
}) {
  return (
    <Input
      type="number"
      inputMode="decimal"
      className="tabular-nums"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      {...props}
    />
  )
}

export type Option = { value: string; label: string; hint?: string }

/** FormData/상태 모두에 쓰기 쉬운 네이티브 select */
export function NativeSelect({
  value,
  onChange,
  options,
  placeholder,
  className,
  ...props
}: Omit<React.ComponentProps<"select">, "value" | "onChange"> & {
  value: string | null | undefined
  onChange: (value: string) => void
  options: readonly Option[]
  placeholder?: string
}) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2 text-sm outline-none focus-visible:ring-3",
        className,
      )}
      {...props}
    >
      {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function SwitchField({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
  hint?: string
}) {
  const id = useId()
  return (
    <div className="flex items-start gap-3 rounded-lg border p-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <div className="flex flex-col gap-0.5">
        <Label htmlFor={id} className="text-sm font-medium">
          {label}
        </Label>
        {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      </div>
    </div>
  )
}

/** text[] 칩 입력 — Enter 또는 쉼표로 추가 */
export function TagsInput({
  value,
  onChange,
  placeholder = "입력 후 Enter",
}: {
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
}) {
  const [draft, setDraft] = useState("")
  const commit = (raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    if (parts.length) onChange([...new Set([...value, ...parts])])
    setDraft("")
  }
  return (
    <div className="border-input dark:bg-input/30 flex min-h-8 flex-wrap items-center gap-1 rounded-lg border px-1.5 py-1">
      {value.map((tag) => (
        <span key={tag} className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs">
          {tag}
          <button type="button" aria-label={`${tag} 삭제`} onClick={() => onChange(value.filter((t) => t !== tag))}>
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        placeholder={value.length ? "" : placeholder}
        className="min-w-24 flex-1 bg-transparent px-1 text-sm outline-none"
        onChange={(e) => {
          if (e.target.value.includes(",")) commit(e.target.value)
          else setDraft(e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            commit(draft)
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1))
          }
        }}
        onBlur={() => draft && commit(draft)}
      />
    </div>
  )
}

/** ISO(UTC) ↔ <input type="datetime-local"> (브라우저 로컬 타임존) */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function DateTimeInput({
  value,
  onChange,
  clearable = true,
}: {
  value: string | null | undefined
  onChange: (iso: string | null) => void
  clearable?: boolean
}) {
  return (
    <div className="flex items-center gap-2">
      <Input
        type="datetime-local"
        className="tabular-nums"
        value={toLocalInput(value)}
        onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)}
      />
      {clearable && value ? (
        <button type="button" className="text-muted-foreground hover:text-foreground text-xs whitespace-nowrap" onClick={() => onChange(null)}>
          지우기
        </button>
      ) : null}
    </div>
  )
}

/** 검색 가능한 다중 선택 체크리스트 */
export function MultiPicker({
  options,
  value,
  onChange,
  max,
  emptyText = "선택할 항목이 없습니다.",
}: {
  options: readonly Option[]
  value: string[]
  onChange: (value: string[]) => void
  max?: number
  emptyText?: string
}) {
  const [q, setQ] = useState("")
  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase()
    return k ? options.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(k)) : options
  }, [options, q])
  const selected = new Set(value)
  const labelOf = new Map(options.map((o) => [o.value, o.label]))

  return (
    <div className="rounded-lg border">
      {value.length ? (
        <div className="flex flex-wrap gap-1 border-b p-2">
          {value.map((v) => (
            <span key={v} className="bg-accent text-accent-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs">
              {labelOf.get(v) ?? v.slice(0, 8)}
              <button type="button" aria-label="선택 해제" onClick={() => onChange(value.filter((x) => x !== v))}>
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
      {options.length > 6 ? (
        <div className="relative border-b">
          <Search className="text-muted-foreground absolute top-2 left-2 size-4" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="검색"
            className="h-8 w-full bg-transparent pr-2 pl-8 text-sm outline-none"
          />
        </div>
      ) : null}
      <ul className="max-h-44 overflow-y-auto p-1">
        {filtered.length === 0 ? <li className="text-muted-foreground p-2 text-xs">{emptyText}</li> : null}
        {filtered.map((o) => {
          const checked = selected.has(o.value)
          const disabled = !checked && max !== undefined && value.length >= max
          return (
            <li key={o.value}>
              <label className={cn("hover:bg-muted flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm", disabled && "cursor-not-allowed opacity-50")}>
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => onChange(checked ? value.filter((x) => x !== o.value) : [...value, o.value])}
                />
                <span className="truncate">{o.label}</span>
                {o.hint ? <span className="text-muted-foreground ml-auto text-xs">{o.hint}</span> : null}
              </label>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** JSON 컬럼 편집 — 문자열 상태를 부모가 보관하고 저장 시 parseJsonField로 파싱 */
export function JsonTextarea({
  value,
  onChange,
  rows = 8,
  template,
}: {
  value: string
  onChange: (value: string) => void
  rows?: number
  template?: unknown
}) {
  let error: string | null = null
  try {
    if (value.trim()) JSON.parse(value)
  } catch (e) {
    error = e instanceof Error ? e.message : "JSON 형식 오류"
  }
  return (
    <div className="flex flex-col gap-1">
      <Textarea
        value={value}
        rows={rows}
        spellCheck={false}
        className={cn("font-mono text-xs", error && "border-destructive")}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="flex items-center gap-3 text-xs">
        {error ? <span className="text-destructive">JSON 오류: {error}</span> : <span className="text-muted-foreground">유효한 JSON</span>}
        <button
          type="button"
          className="text-primary ml-auto hover:underline"
          onClick={() => {
            try {
              onChange(JSON.stringify(JSON.parse(value || "null"), null, 2))
            } catch {
              /* 형식 오류 시 무시 */
            }
          }}
        >
          정렬
        </button>
        {template !== undefined ? (
          <button type="button" className="text-primary hover:underline" onClick={() => onChange(JSON.stringify(template, null, 2))}>
            템플릿 넣기
          </button>
        ) : null}
      </div>
    </div>
  )
}

export function stringifyJson(value: unknown): string {
  return JSON.stringify(value ?? null, null, 2)
}

/** 저장 직전 JSON 파싱 — 실패 시 throw(Error 메시지 = 필드명) */
export function parseJsonField(label: string, text: string, fallback: unknown): unknown {
  if (!text.trim()) return fallback
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`${label} JSON 형식이 올바르지 않습니다.`)
  }
}
