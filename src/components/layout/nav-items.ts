import { BookOpenIcon, CalculatorIcon, GemIcon, NotebookPenIcon, PuzzleIcon, HomeIcon, SearchCheckIcon, SwordsIcon, UserRoundIcon, UsersRoundIcon, type LucideIcon } from "lucide-react"

export type NavItem = { href: string; label: string; icon: LucideIcon }

/** 모바일 하단 5탭 & PC 사이드바 공용 메인 내비게이션 (PRD §4) */
export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "홈", icon: HomeIcon },
  { href: "/characters", label: "캐릭터", icon: UsersRoundIcon },
  { href: "/parties", label: "파티", icon: SwordsIcon },
  { href: "/cases", label: "추리수첩", icon: SearchCheckIcon },
  { href: "/my", label: "내 정보", icon: UserRoundIcon },
]

export function isNavActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}

/** 사이드바 보조 메뉴 (모바일은 홈 허브에서 진입) */
export const SUB_NAV: NavItem[] = [
  { href: "/motives", label: "동기 카드", icon: BookOpenIcon },
  { href: "/guides", label: "가이드 · 장비", icon: GemIcon },
  { href: "/parties/builder", label: "촉매 빌더", icon: PuzzleIcon },
  { href: "/calculator", label: "육성 계산기", icon: CalculatorIcon },
  { href: "/cases/notebook", label: "자유 사건 수첩", icon: NotebookPenIcon },
]
