import type { Metadata } from "next"

import { PageHeader } from "@/components/layout/page-header"

export const metadata: Metadata = { title: "개인정보 처리방침" }

/** Cloud SSO 프로덕션 심사용 초안 — 운영 정보 확정 후 시행일·문의처를 갱신한다 */
export default function PrivacyPage() {
  return (
    <article className="max-w-3xl space-y-6 text-sm leading-relaxed">
      <PageHeader title="개인정보 처리방침" description="실버 팰리스 가이드북(비공식 팬사이트)" />

      <section className="space-y-2">
        <h2 className="text-base font-semibold">1. 수집 항목</h2>
        <p>
          Google · Discord · Naver 소셜 로그인 시 각 서비스가 제공하는 고유 식별자, 닉네임, 프로필 이미지를
          수집합니다. Naver 로그인은 이메일을 수집하지 않습니다.
        </p>
        <p>
          서비스 이용 중 사용자가 직접 입력한 보유 캐릭터, 육성 재화, 숙제 체크, 추리 수첩 메모, 파티 빌드 정보가
          저장됩니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">2. 이용 목적</h2>
        <p>로그인 식별 및 PC·모바일 기기 간 개인화 데이터 동기화에만 사용합니다.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">3. 보관 및 파기</h2>
        <p>
          회원 탈퇴 시 계정 및 모든 동기화 데이터는 즉시 영구 삭제됩니다. 오류 제보 내역은 작성자 정보가 제거된
          상태로 보관될 수 있습니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">4. 처리 위탁</h2>
        <p>데이터 저장 및 인증: Supabase · 호스팅: Vercel</p>
      </section>
    </article>
  )
}
