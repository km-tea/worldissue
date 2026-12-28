-- Neon SQL Editor에서 한 번 실행하세요.
-- 한국 시간 기준, 학생 이름별 하루 AI 힌트 호출 횟수를 저장합니다.
create table if not exists climate_ai_usage (
  usage_date date not null,
  student_key text not null,
  call_count integer not null default 0 check (call_count between 0 and 3),
  updated_at timestamptz not null default now(),
  primary key (usage_date, student_key)
);

create index if not exists idx_climate_ai_usage_date
  on climate_ai_usage(usage_date);
