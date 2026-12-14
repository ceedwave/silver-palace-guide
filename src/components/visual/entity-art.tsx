import { StarIcon } from "lucide-react"

import { ArtImage } from "@/components/visual/art-image"
import { IDENTITY_ICON, IDENTITY_TONE, ROLE_ICON } from "@/components/visual/symbols"
import { assetUrl } from "@/lib/assets"
import { identityLabel, roleLabel } from "@/lib/constants/game"
import { cn } from "@/lib/utils"
import type { CombatRole, IdentityType, ReactorElement } from "@/types/database"

type Props = {
  name: string
  /** 이미지 경로(없으면 폴백 카드) */
  src?: string | null
  element?: ReactorElement | null
  identity?: IdentityType | null
  role?: CombatRole | null
  rarity?: number | null
  /** 폴백 레이아웃 종류 */
  kind?: "character" | "motive" | "banner" | "item"
  className?: string
}

/**
 * 엔티티 비주얼. 이미지가 있으면 `assetUrl()` 이미지를, 없으면(또는 로드 실패 시)
 * 속성(또는 신분) 파스텔 그라데이션 + 이니셜 + 역할/신분 심볼 카드를 보여 준다.
 * 부모가 크기를 정하도록 기본은 `aspect-square w-full`.
 */
export function EntityArt({ name, src, element, identity, role, rarity, kind = "character", className }: Props) {
  const tone: ReactorElement = element ?? (identity ? IDENTITY_TONE[identity] : "alba")
  const url = assetUrl(src)
  const RoleIcon = role ? ROLE_ICON[role] : null
  const IdentityIcon = identity ? IDENTITY_ICON[identity] : null
  const initial = Array.from(name.trim())[0] ?? "?"
  const label = [name, role ? roleLabel(role) : null, identity ? identityLabel(identity) : null].filter(Boolean).join(" · ")

  return (
    <div
      role="img"
      aria-label={label}
      className={cn("relative isolate aspect-square w-full overflow-hidden rounded-xl select-none [container-type:inline-size]", className)}
      style={{
        backgroundImage: [
          "radial-gradient(120% 90% at 85% 0%, color-mix(in oklab, var(--brand-violet) 22%, transparent), transparent 60%)",
          `linear-gradient(145deg, var(--element-${tone}-bg), color-mix(in oklab, var(--element-${tone}-bg) 45%, var(--accent)))`,
        ].join(", "),
        color: `var(--element-${tone}-fg)`,
      }}
    >
      {/* 장식 링 */}
      <span
        aria-hidden
        className="absolute -right-[18%] -bottom-[22%] size-[70%] rounded-full border-[6px] opacity-15"
        style={{ borderColor: "currentColor" }}
      />
      {kind === "banner" ? (
        <span className="absolute inset-0 flex items-center justify-center p-3 text-center text-sm leading-tight font-bold [text-wrap:balance]">
          {name}
        </span>
      ) : (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center font-black tracking-tight opacity-90"
          style={{ fontSize: "clamp(1.25rem, 40cqw, 5rem)" }}
        >
          {kind === "motive" && IdentityIcon ? <IdentityIcon className="size-[38%] opacity-80" strokeWidth={1.5} /> : initial}
        </span>
      )}
      {IdentityIcon && kind !== "motive" ? (
        <span
          aria-hidden
          className="bg-background/60 absolute top-[6%] left-[6%] flex size-[20%] min-h-5 min-w-5 items-center justify-center rounded-full backdrop-blur-sm"
        >
          <IdentityIcon className="size-[60%]" />
        </span>
      ) : null}
      {RoleIcon ? (
        <span
          aria-hidden
          className="bg-background/60 absolute right-[6%] bottom-[6%] flex size-[22%] min-h-5 min-w-5 items-center justify-center rounded-lg backdrop-blur-sm"
        >
          <RoleIcon className="size-[60%]" />
        </span>
      ) : null}
      {rarity && kind !== "banner" ? (
        <span aria-hidden className="absolute bottom-[7%] left-[7%] flex items-center gap-0.5 text-[10px] font-bold">
          {rarity}
          <StarIcon className="size-3 fill-current" />
        </span>
      ) : null}
      {url ? <ArtImage src={url} alt={name} /> : null}
    </div>
  )
}
