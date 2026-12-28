-- Neon SQL Editor에서 실행
create extension if not exists pgcrypto;

create table if not exists classrooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  join_code_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists climate_reports (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid references classrooms(id) on delete cascade,
  country_code varchar(3) not null,
  country_name_ko text not null,
  author_name text not null,
  climate_type text not null,
  climate_type_detail text,
  problem text not null,
  impact text,
  solution text not null default '',
  action text,
  source_url text,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_climate_reports_country
  on climate_reports(country_code);
create index if not exists idx_climate_reports_status
  on climate_reports(status);
create index if not exists idx_climate_reports_created
  on climate_reports(created_at desc);

-- 1차 버전에서는 국가별 데이터는 GeoJSON의 ISO 코드를 사용합니다.
-- 학급은 하나의 공동 조사 공간으로 운영합니다.
-- 운영 전에는 로그인/학급 참여 및 관리자 권한을 강화한 인증 구조로 전환하세요.

-- 기존 v2 데이터베이스에도 적용할 수 있는 확장 설정
alter table climate_reports add column if not exists climate_type_detail text;
alter table climate_reports drop constraint if exists climate_reports_climate_type_check;
alter table climate_reports alter column solution set default '';
alter table climate_reports alter column solution drop not null;

create table if not exists climate_comments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references climate_reports(id) on delete cascade,
  author_name text not null,
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_climate_comments_report
  on climate_comments(report_id, created_at);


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
