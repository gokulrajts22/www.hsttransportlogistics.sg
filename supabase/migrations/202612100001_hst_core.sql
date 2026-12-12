-- HST Transport & Logistics: Supabase schema and row-level security
-- Run in Supabase SQL Editor. Never disable RLS in production.

create extension if not exists pgcrypto;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'customer' check (role in ('admin','customer','company')),
  company_id uuid references public.companies(id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  tracking_ref text not null unique,
  customer_name text not null,
  customer_email text not null,
  owner_id uuid references auth.users(id) on delete set null,
  company_id uuid references public.companies(id) on delete set null,
  cargo_type text not null default 'Import' check (cargo_type in ('Import','Export')),
  service text not null,
  origin text not null,
  destination text not null,
  status text not null default 'Booked',
  eta date,
  notes text not null default '',
  public_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  service text not null,
  shipment_type text not null default 'Import',
  origin text not null default '',
  destination text not null default '',
  message text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists shipments_owner_idx on public.shipments(owner_id);
create index if not exists shipments_company_idx on public.shipments(company_id);
create index if not exists shipments_email_idx on public.shipments(lower(customer_email));
create index if not exists quotes_created_idx on public.quote_requests(created_at desc);

create or replace function public.current_profile_role()
returns text language sql stable security definer
set search_path = public
as $$ select role from public.profiles where id = auth.uid() and active = true $$;

create or replace function public.current_profile_company()
returns uuid language sql stable security definer
set search_path = public
as $$ select company_id from public.profiles where id = auth.uid() and active = true $$;

create or replace function public.current_profile_active()
returns boolean language sql stable security definer
set search_path = public
as $$ select coalesce((select active from public.profiles where id = auth.uid()), false) $$;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles(id,email,full_name,role)
  values(new.id, coalesce(new.email,''), coalesce(new.raw_user_meta_data->>'full_name',''), 'customer')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_hst on auth.users;
create trigger on_auth_user_created_hst after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.shipments enable row level security;
alter table public.quote_requests enable row level security;

drop policy if exists "profile self or admin read" on public.profiles;
create policy "profile self or admin read" on public.profiles for select to authenticated
using (id = auth.uid() or public.current_profile_role() = 'admin');
drop policy if exists "admin update profiles" on public.profiles;
create policy "admin update profiles" on public.profiles for update to authenticated
using (public.current_profile_role() = 'admin') with check (public.current_profile_role() = 'admin');

drop policy if exists "company visible to members or admin" on public.companies;
create policy "company visible to members or admin" on public.companies for select to authenticated
using (id = public.current_profile_company() or public.current_profile_role() = 'admin');

drop policy if exists "shipment read by assigned users" on public.shipments;
create policy "shipment read by assigned users" on public.shipments for select to authenticated
using (
  public.current_profile_active() = true
  and (
    public.current_profile_role() = 'admin'
    or owner_id = auth.uid()
    or lower(customer_email) = lower(coalesce(auth.jwt()->>'email',''))
    or (company_id is not null and company_id = public.current_profile_company())
  )
);

drop policy if exists "admin insert shipments" on public.shipments;
create policy "admin insert shipments" on public.shipments for insert to authenticated
with check (public.current_profile_role() = 'admin');

drop policy if exists "admin update shipments" on public.shipments;
create policy "admin update shipments" on public.shipments for update to authenticated
using (public.current_profile_role() = 'admin')
with check (public.current_profile_role() = 'admin');

drop policy if exists "admin delete shipments" on public.shipments;
create policy "admin delete shipments" on public.shipments for delete to authenticated
using (public.current_profile_role() = 'admin');

drop policy if exists "public quote submit" on public.quote_requests;
create policy "public quote submit" on public.quote_requests for insert to anon, authenticated
with check (user_id is null or user_id = auth.uid());

drop policy if exists "admin quote read" on public.quote_requests;
create policy "admin quote read" on public.quote_requests for select to authenticated
using (public.current_profile_role() = 'admin');

-- Public tracking returns only a deliberately limited subset of shipment data.
create or replace function public.public_track_shipment(tracking_code text)
returns table(
  ref text, cargo_type text, service text, origin text, destination text,
  status text, eta date, public_notes text, updated_at timestamptz
)
language sql stable security definer
set search_path = public
as $$
  select s.tracking_ref, s.cargo_type, s.service, s.origin, s.destination,
         s.status, s.eta, s.public_notes, s.updated_at
  from public.shipments s
  where upper(s.tracking_ref) = upper(trim(tracking_code))
  limit 1
$$;
revoke all on function public.public_track_shipment(text) from public;
grant execute on function public.public_track_shipment(text) to anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.companies, public.shipments, public.quote_requests to authenticated;
grant update on public.profiles to authenticated;
grant insert, update, delete on public.shipments to authenticated;
grant insert on public.quote_requests to anon, authenticated;

-- Realtime publication for portal shipment synchronization.
do $$
begin
  alter publication supabase_realtime add table public.shipments;
exception when duplicate_object then null;
when undefined_object then null;
end $$;

-- BOOTSTRAP THE FIRST ADMIN AFTER CREATING ITS AUTH USER IN SUPABASE DASHBOARD:
-- update public.profiles set role='admin', active=true where lower(email)=lower('YOUR_ADMIN_EMAIL');
-- Never put an admin password or Supabase service-role key in frontend source.
