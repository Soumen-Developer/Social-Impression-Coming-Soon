-- Leads from the website. Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
create table if not exists public.leads (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source     text  not null check (char_length(source) between 1 and 80),
  name       text  not null default '' check (char_length(name) <= 120),
  email      text  not null default '' check (char_length(email) <= 255),
  phone      text  not null default '' check (char_length(phone) <= 40),
  country    text  not null default '' check (char_length(country) <= 80),
  city       text  not null default '' check (char_length(city) <= 80),
  region     text  not null default '' check (char_length(region) <= 80),
  ip         text  not null default '' check (char_length(ip) <= 60),
  referrer   text  not null default '' check (char_length(referrer) <= 500),
  user_agent text  not null default '' check (char_length(user_agent) <= 500),
  details    jsonb not null default '{}' check (octet_length(details::text) <= 8000),
  ref        text  unique  -- set by the server, so a lead that is sent twice is stored once
);

-- The website's key may add leads and nothing else. Leads are read in the Supabase dashboard
alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant insert on public.leads to anon;
drop policy if exists "website can add leads" on public.leads;
create policy "website can add leads" on public.leads for insert to anon with check (true);

notify pgrst, 'reload schema';
