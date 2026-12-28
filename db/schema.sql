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
  climate_type text not null check (
    climate_type in ('폭염','가뭄','홍수','산불','빙하 감소','태풍·폭풍','생태계 파괴','해수면 상승')
  ),
  problem text not null,
  impact text,
  solution text not null,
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