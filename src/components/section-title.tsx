import { cn } from "@/lib/utils"

/** Prydwen 스타일 좌측 악센트 바 섹션 제목 */
export function SectionTitle({
  as: Tag = "h3",
  className,
  children,
  ...props
}: React.ComponentProps<"h2"> & { as?: "h2" | "h3" }) {
  return (
    <Tag className={cn("section-accent text-sm font-semibold tracking-tight", className)} {...props}>
      {children}
    </Tag>
  )
}
