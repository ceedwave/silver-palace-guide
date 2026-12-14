import Link from "next/link"

/** 비공식 팬사이트 면책 푸터 (PRD §5) */
export function SiteFooter() {
  return (
    <footer className="text-muted-foreground border-t px-4 py-6 text-xs leading-relaxed md:px-8">
      <p>
        본 사이트는 《실버 팰리스》의 비공식 팬 가이드북이며, 게임 내 모든 이미지·명칭·콘텐츠의 저작권은 Elementa /
        Silver Studio에 있습니다.
      </p>
      <p className="mt-2">
        <Link href="/privacy" className="hover:text-foreground underline underline-offset-2">
          개인정보 처리방침
        </Link>
      </p>
    </footer>
  )
}
