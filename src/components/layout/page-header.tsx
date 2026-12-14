export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {description ? <p className="text-muted-foreground mt-1 text-sm">{description}</p> : null}
    </div>
  )
}

/** 후속 Phase에서 구현될 화면 자리표시 */
export function ComingSoon({ phase, children }: { phase: string; children?: React.ReactNode }) {
  return (
    <div className="bg-card rounded-xl border border-dashed p-8 text-center">
      <span className="bg-accent text-accent-foreground inline-block rounded-full px-3 py-1 text-xs font-semibold">
        {phase} 구현 예정
      </span>
      {children ? <div className="text-muted-foreground mt-3 text-sm">{children}</div> : null}
    </div>
  )
}
