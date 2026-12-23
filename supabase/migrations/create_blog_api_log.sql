-- Log of every blog API token request. Also used for the hourly rate limit.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
create table if not exists public.blog_api_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  token_id text not null,
  method text not null,
  path text not null,
  status integer not null default 0, -- 0 = still running or crashed
  ip text not null default '',
  user_agent text not null default ''
);
create index if not exists blog_api_log_created_idx on public.blog_api_log (created_at desc);
alter table public.blog_api_log enable row level security;
