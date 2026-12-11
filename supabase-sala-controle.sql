-- =============================================================================
-- ALM AI · Migration Supabase Postgres: Mini Clarity Próprio + Sala de Controle
-- Arquivo: supabase-sala-controle.sql
-- Compatível 100% com o pacote de alerta de vendas do Apolo (alm_sales_alerts).
-- Boas práticas: bigint identity, timestamptz, numeric(12,2), índices parciais,
-- RLS ativo sem políticas públicas e REVOKE explícito de anon/authenticated.
-- =============================================================================

-- 1) Sessões da Landing Page (1 linha por visitante/sessão alm_sid)
create table if not exists public.alm_lp_sessions (
  session_id text primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  engaged_seconds integer not null default 0 check (engaged_seconds >= 0 and engaged_seconds <= 86400),
  max_scroll_pct smallint not null default 0 check (max_scroll_pct >= 0 and max_scroll_pct <= 100),
  device_type text not null default 'mobile' check (device_type in ('mobile', 'tablet', 'desktop')),
  os_name text,
  browser_name text,
  viewport_w integer check (viewport_w is null or viewport_w >= 0),
  viewport_h integer check (viewport_h is null or viewport_h >= 0),
  landing_path text,
  referrer_host text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  fbclid text,
  viewed_plans boolean not null default false,
  opened_video boolean not null default false,
  clicked_cta boolean not null default false,
  started_checkout boolean not null default false,
  selected_plan text,
  selected_cycle text,
  converted boolean not null default false,
  converted_amount_brl numeric(12, 2) check (converted_amount_brl is null or converted_amount_brl >= 0),
  events_count integer not null default 0 check (events_count >= 0)
);

create index if not exists idx_alm_lp_sessions_first_seen
  on public.alm_lp_sessions (first_seen_at desc);

create index if not exists idx_alm_lp_sessions_last_seen
  on public.alm_lp_sessions (last_seen_at desc);

create index if not exists idx_alm_lp_sessions_creative
  on public.alm_lp_sessions (utm_campaign, utm_content)
  where utm_campaign is not null or utm_content is not null;

create index if not exists idx_alm_lp_sessions_checkout
  on public.alm_lp_sessions (first_seen_at desc)
  where started_checkout = true;

-- 2) Eventos granulares da jornada ("Mini Clarity": cliques, scroll, vídeo, planos, saída)
create table if not exists public.alm_lp_events (
  id bigint generated always as identity primary key,
  session_id text not null references public.alm_lp_sessions(session_id) on delete cascade,
  event_type text not null,
  label text,
  target_url text,
  plan_code text,
  billing_cycle text,
  scroll_pct smallint check (scroll_pct is null or (scroll_pct >= 0 and scroll_pct <= 100)),
  engaged_seconds integer check (engaged_seconds is null or engaged_seconds >= 0),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_alm_lp_events_session_created
  on public.alm_lp_events (session_id, created_at asc);

create index if not exists idx_alm_lp_events_created_at
  on public.alm_lp_events (created_at desc);

create index if not exists idx_alm_lp_events_type_created
  on public.alm_lp_events (event_type, created_at desc);

-- 3) Vendas confirmadas pelo Asaas + trava idempotente (100% alinhado ao pacote do Apolo)
create table if not exists public.alm_sales_alerts (
  id bigint generated always as identity primary key,
  asaas_payment_id text not null unique,
  asaas_event text not null,
  buyer_name text not null,
  plan_code text not null,
  plan_label text not null,
  billing_cycle text not null,
  amount_brl numeric(12, 2) not null check (amount_brl >= 0),
  payment_method text not null,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  session_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_alm_sales_alerts_created_at
  on public.alm_sales_alerts (created_at desc);

create index if not exists idx_alm_sales_alerts_utm_creative
  on public.alm_sales_alerts (utm_campaign, utm_content)
  where utm_campaign is not null or utm_content is not null;

create index if not exists idx_alm_sales_alerts_session
  on public.alm_sales_alerts (session_id)
  where session_id is not null;

-- 4) Assinaturas Web Push (VAPID) dos celulares autorizados na Sala de Controle (/controle)
create table if not exists public.alm_push_subscriptions (
  id bigint generated always as identity primary key,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  device_label text,
  user_agent text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  last_notified_at timestamptz
);

create index if not exists idx_alm_push_subscriptions_active
  on public.alm_push_subscriptions (active)
  where active = true;

-- 5) Segurança (RLS + isolamento total de acesso público; leitura/escrita apenas via Service Role no backend)
alter table public.alm_lp_sessions enable row level security;
alter table public.alm_lp_events enable row level security;
alter table public.alm_sales_alerts enable row level security;
alter table public.alm_push_subscriptions enable row level security;

revoke all on table public.alm_lp_sessions from anon, authenticated;
revoke all on table public.alm_lp_events from anon, authenticated;
revoke all on table public.alm_sales_alerts from anon, authenticated;
revoke all on table public.alm_push_subscriptions from anon, authenticated;
