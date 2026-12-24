create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  place_id text not null unique,
  name text not null,
  category text not null,
  city text not null,
  address text,
  phone text,
  website text,
  maps_url text,
  rating numeric,
  reviews integer,
  score integer not null,
  temperature text not null check (temperature in ('hot', 'warm', 'cold')),
  reasons text[] not null default '{}',
  draft text,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'replied', 'not_interested', 'converted')),
  source text not null default 'places' check (source in ('places', 'manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.leads add column if not exists source text not null default 'places';
alter table public.leads add column if not exists updated_at timestamptz not null default now();
alter table public.leads drop constraint if exists leads_temperature_check;
alter table public.leads add constraint leads_temperature_check
  check (temperature in ('hot', 'warm', 'cold'));
alter table public.leads drop constraint if exists leads_status_check;
alter table public.leads add constraint leads_status_check
  check (status in ('new', 'contacted', 'replied', 'not_interested', 'converted'));
alter table public.leads drop constraint if exists leads_source_check;
alter table public.leads add constraint leads_source_check check (source in ('places', 'manual'));

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_score_idx on public.leads (score desc);
alter table public.leads enable row level security;
