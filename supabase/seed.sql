-- =============================================================
-- 초기 개발용 시드 데이터 (supabase db reset 시 적용)
-- =============================================================

-- 고유 용어 인라인 툴팁 샘플 (설명은 운영 중 공식 표현으로 갱신)
insert into public.glossary_terms (term_ko, term_en, short_desc, category) values
  ('리액터', 'Reactor', '캐릭터의 7개 속성 체계. 속성 공명과 상태이상 트리거의 기준이 됩니다.', 'combat'),
  ('신분', 'Identity', '캐릭터와 동기 카드를 잇는 6종 분류. 같은 신분일 때 동기 카드 고유 패시브가 발동합니다.', 'system'),
  ('촉매', 'Catalyst', '파티 공용 버프 장치. 4인 파티 전체 코스트 합계는 최대 14입니다.', 'system'),
  ('계시', 'Epiphany', '코어 장신구. 단독 고유 패시브와 추가 옵션 4종을 가집니다.', 'equipment'),
  ('전술 습격', 'Tactical Assault', '퀵스왑으로 대기 캐릭터를 즉시 투입하는 연계 동작입니다.', 'combat')
on conflict (term_ko) do nothing;

-- 관리자 지정 (최초 1회, Supabase SQL Editor에서 본인 계정으로 실행)
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = '<your-login-email>');
