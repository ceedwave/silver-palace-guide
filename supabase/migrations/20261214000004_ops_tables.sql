-- =============================================================
-- 0004. C그룹: 운영 & 자동화 테이블 (docs/db_schema.md §5)
-- =============================================================

-- 1) 유저 오류/개선 제보 (비로그인 제보 허용, 탈퇴 시 익명화)
create table public.issue_reports (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.profiles(id) on delete set null,
  entity_type       text not null,
  entity_id         uuid,
  message           text not null,
  status            public.report_status not null default 'open',
  admin_note        text,
  created_at        timestamptz not null default now()
);

-- 2) 자동화 수집/파싱 실행 로그 & 검수 큐
create table public.automation_runs (
  id                uuid primary key default gen_random_uuid(),
  job_type          text not null,
  source_url        text,
  status            text not null check (status in ('success', 'pending_review', 'failed', 'noop')),
  extracted_payload jsonb,
  error_message     text,
  created_at        timestamptz not null default now()
);
