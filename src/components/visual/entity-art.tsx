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
  /** 이미지 맞춤 모드 (전신 스플래시는 contain 권장) */
  fit?: "cover" | "contain"
  /** 이미지가 있을 때 코너 오버레이 배지 숨김 여부 */
  hideOverlayBadges?: boolean
  imgClassName?: string
  className?: string
}

/**
 * 엔티티 비주얼.
 * - 이미지가 있으면 은은한 속성 스튜디오 배경 위에 컷아웃/초상화를 자연스럽게 배치하고(뒤에 폴백 글자 비침 없음),
 *   코너 배지는 이미지 위(z-10)에 프로스트 글래스로 깔끔하게 얹는다.
 * - 이미지가 없거나 로드 실패 시 속성 파스텔 그라데이션 + 이니셜/심볼 폴백 카드를 표시한다.
 */
export function EntityArt({
  name,
  src,
  element,
  identity,
  role,
  rarity,
  kind = "character",
  fit = "cover",
  hideOverlayBadges = false,
  imgClassName,
  className,
}: Props) {
  const tone: ReactorElement = element ?? (identity ? IDENTITY_TONE[identity] : "alba")
  const url = assetUrl(src)
  const RoleIcon = role ? ROLE_ICON[role] : null
  const IdentityIcon = identity ? IDENTITY_ICON[identity] : null
  const initial = Array.from(name.trim())[0] ?? "?"
  const label = [name, role ? roleLabel(role) : null, identity ? identityLabel(identity) : null].filter(Boolean).join(" · ")

  const fallbackBody = (
    <>
      {/* 폴백 전용 장식 링 */}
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
    </>
  )

  const showBadges = !hideOverlayBadges || !url

  return (
    <div
      role="img"
      aria-label={label}
      className={cn("relative isolate aspect-square w-full overflow-hidden rounded-xl select-none [container-type:inline-size]", className)}
      style={{
        backgroundImage:
          url && fit === "contain"
            ? undefined
            : url
              ? [
                  "radial-gradient(90% 80% at 50% 15%, color-mix(in oklab, var(--card) 72%, transparent), transparent 70%)",
                  `linear-gradient(165deg, color-mix(in oklab, var(--element-${tone}-bg) 75%, var(--card)), color-mix(in oklab, var(--element-${tone}-bg) 35%, var(--accent)))`,
                ].join(", ")
              : [
                  "radial-gradient(120% 90% at 85% 0%, color-mix(in oklab, var(--brand-violet) 22%, transparent), transparent 60%)",
                  `linear-gradient(145deg, var(--element-${tone}-bg), color-mix(in oklab, var(--element-${tone}-bg) 45%, var(--accent)))`,
                ].join(", "),
        color: `var(--element-${tone}-fg)`,
      }}
    >
      {url ? (
        <>
          <ArtImage src={url} alt={name} fit={fit} imgClassName={imgClassName} fallback={fallbackBody} />
          {/* 하단 은은한 비네팅으로 카드 본문과 부드럽게 연결 */}
          {fit === "cover" ? (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-1/3 bg-gradient-to-t from-black/20 via-black/5 to-transparent dark:from-black/40"
            />
          ) : null}
        </>
      ) : (
        fallbackBody
      )}

      {showBadges && IdentityIcon && kind !== "motive" ? (
        <span
          aria-hidden
          className="bg-background/80 absolute top-[6%] left-[6%] z-10 flex size-[20%] min-h-5 min-w-5 items-center justify-center rounded-full shadow-xs ring-1 ring-black/5 backdrop-blur-md dark:ring-white/10"
        >
          <IdentityIcon className="size-[58%]" />
        </span>
      ) : null}
      {showBadges && RoleIcon ? (
        <span
          aria-hidden
          className="bg-background/80 absolute right-[6%] bottom-[6%] z-10 flex size-[22%] min-h-5 min-w-5 items-center justify-center rounded-lg shadow-xs ring-1 ring-black/5 backdrop-blur-md dark:ring-white/10"
        >
          <RoleIcon className="size-[58%]" />
        </span>
      ) : null}
      {showBadges && rarity && kind !== "banner" ? (
        <span
          aria-hidden
          className={cn(
            "absolute bottom-[6%] left-[6%] z-10 flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold shadow-xs backdrop-blur-md",
            rarity === 5
              ? "bg-amber-500/90 text-white"
              : "bg-indigo-500/85 text-white",
          )}
        >
          {rarity}
          <StarIcon className="size-2.5 fill-current" />
        </span>
      ) : null}
    </div>
  )
}
