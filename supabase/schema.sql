-- Aurelia Estates — Supabase PostgreSQL Schema, RLS & Storage Policies
-- Run this script once in Supabase Dashboard -> SQL Editor.

-- Reusable updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Properties
create table if not exists public.properties (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{2,128}$'),
  code text not null check (char_length(code) between 2 and 32),
  title text not null check (char_length(title) between 2 and 140),
  slug text not null unique check (char_length(slug) between 2 and 140),
  purpose text not null check (purpose in ('buy', 'rent', 'pg', 'commercial')),
  category text default '',
  listing_type text check (listing_type in ('Resale', 'New Project')),
  locality text not null check (char_length(locality) between 1 and 80),
  sector text default '',
  city text default '',
  society text default '',
  address text default '',
  configuration text default '',
  bedrooms integer default 0,
  bathrooms integer default 0,
  carpet_area numeric default 0,
  super_built_up_area numeric default 0,
  price_display text not null,
  price_numeric numeric not null check (price_numeric >= 0),
  maintenance_monthly text default '',
  price_per_sq_ft text default '',
  floor_info text default '',
  facing text default '',
  furnishing text check (furnishing in ('Semi-Furnished', 'Fully Furnished', 'Unfurnished')),
  ownership text default '',
  property_age text default '',
  possession text default '',
  parking text default '',
  rera_id text default '',
  oc_status text default '',
  status text not null check (status in ('Published', 'Draft', 'Under Negotiation', 'Sold', 'Rented', 'Archived')),
  is_featured boolean default false,
  is_verified boolean default false,
  image_url text not null check (char_length(image_url) <= 600),
  gallery_urls text[] default '{}' check (coalesce(array_length(gallery_urls, 1), 0) <= 12),
  description text default '' check (char_length(description) <= 2000),
  amenities text[] default '{}' check (coalesce(array_length(amenities, 1), 0) <= 40),
  views integer default 0,
  enquiries_count integer default 0,
  visits_count integer default 0,
  updated_label text default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Enquiries (publicly creatable with status = 'New', admin-only management)
create table if not exists public.enquiries (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{2,128}$'),
  name text not null check (char_length(name) between 2 and 120),
  phone text not null check (char_length(phone) between 6 and 40),
  email text default '',
  property_id text default '',
  property_title text default '',
  property_code text default '',
  locality text default '',
  budget text default '',
  purpose text not null,
  source text not null check (source in ('Website', 'WhatsApp', 'Owner', 'Phone', 'Referral', 'Instagram')),
  message text default '' check (char_length(message) <= 1200),
  status text not null default 'New' check (status in ('New', 'Contacted', 'Visit Scheduled', 'Converted', 'Closed')),
  received_label text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Leads CRM Pipeline (admin-only)
create table if not exists public.leads (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{2,128}$'),
  name text not null check (char_length(name) between 2 and 120),
  phone text default '',
  email text default '',
  purpose text not null check (purpose in ('Buy', 'Rent', 'PG', 'Commercial')),
  configuration text default '',
  locality text not null,
  budget text not null,
  source text not null,
  agent_name text not null,
  stage text not null check (stage in ('New', 'Contacted', 'Qualified', 'Site Visit', 'Negotiation', 'Converted', 'Lost')),
  highlight_tag text default '',
  next_follow_up text default '',
  notes text default '' check (char_length(notes) <= 1500),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Site Visits (admin-only)
create table if not exists public.site_visits (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{2,128}$'),
  prospect_name text not null check (char_length(prospect_name) between 2 and 120),
  prospect_phone text default '',
  property_id text default '',
  property_title text not null,
  property_code text default '',
  locality text not null,
  date_label text not null,
  time_slot text not null,
  tour_type text not null check (tour_type in ('In-Person Tour', 'Video Walkthrough')),
  agent_name text not null,
  status text not null check (status in ('Confirmed', 'Pending', 'Completed', 'Cancelled')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Agents (admin-only)
create table if not exists public.agents (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{2,128}$'),
  name text not null check (char_length(name) between 2 and 100),
  initials text not null check (char_length(initials) <= 4),
  phone text default '',
  email text default '',
  role text not null check (role in ('Principal Broker', 'Senior Advisor', 'Leasing Specialist')),
  rera_id text not null,
  territories text not null,
  active_leads integer default 0,
  deals_count integer default 0,
  volume_label text default '',
  avg_sla_minutes integer default 0,
  routing_active boolean not null default true,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Testimonials (published public, CRUD admin-only)
create table if not exists public.testimonials (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{2,128}$'),
  quote text not null check (char_length(quote) between 10 and 600),
  author_name text not null check (char_length(author_name) between 2 and 100),
  author_initials text not null check (char_length(author_initials) <= 4),
  role text not null,
  locality_tag text not null,
  status text not null check (status in ('Published', 'Draft', 'Hidden')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Site Settings (single row id = 'brand')
create table if not exists public.site_settings (
  id text primary key check (id = 'brand'),
  company_name text not null,
  tagline text default '',
  primary_color text not null,
  secondary_color text default '',
  accent_color text not null,
  surface_color text not null,
  text_color text default '',
  phone text default '',
  whatsapp text default '',
  email text default '',
  office_address text default '',
  service_localities text default '',
  maharera_id text default '',
  domain text default '',
  instagram_url text default '',
  linkedin_url text default '',
  hero_headline text default '',
  hero_subtitle text default '',
  hero_cta_text text default '',
  hero_background_url text default '',
  meta_title text default '',
  meta_description text default '',
  sections_enabled jsonb default '{}'::jsonb,
  routing_rules jsonb default '{}'::jsonb,
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now()
);

-- 8. Admin Allowlist (RBAC)
create table if not exists public.admins (
  uid uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('Principal Broker', 'Admin')),
  added_by text not null,
  created_at timestamptz not null default now()
);

-- 9. One-Time Broker Invitations
create table if not exists public.admin_invites (
  email text primary key check (email = lower(email)),
  name text not null,
  role text not null check (role in ('Principal Broker', 'Senior Advisor', 'Leasing Specialist')),
  access_role text not null check (access_role in ('Principal Broker', 'Admin')),
  invite_code text not null check (char_length(invite_code) between 6 and 24),
  agent_id text default '',
  status text not null check (status in ('Pending', 'Accepted', 'Revoked')),
  invited_by uuid not null references auth.users(id),
  accepted_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idempotent ID format & array-length constraints for pre-existing tables
do $$
declare tbl text;
begin
  foreach tbl in array array[
    'properties', 'enquiries', 'leads', 'site_visits', 'agents', 'testimonials'
  ] loop
    if not exists (
      select 1 from pg_constraint
      where conname = tbl || '_id_format_chk'
        and conrelid = format('public.%I', tbl)::regclass
    ) then
      execute format(
        'alter table public.%I add constraint %I check (id ~ ''^[a-zA-Z0-9_-]{2,128}$'')',
        tbl, tbl || '_id_format_chk'
      );
    end if;
  end loop;

  if not exists (
    select 1 from pg_constraint
    where conname = 'properties_gallery_urls_len_chk'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint properties_gallery_urls_len_chk
      check (coalesce(array_length(gallery_urls, 1), 0) <= 12);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'properties_amenities_len_chk'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint properties_amenities_len_chk
      check (coalesce(array_length(amenities, 1), 0) <= 40);
  end if;
end $$;

-- Server-enforced temporal integrity (blocks client backdated created_at & preserves it on update)
create or replace function public.enforce_temporal_integrity()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at = now();
    new.updated_at = now();
  else
    new.created_at = old.created_at;
    new.updated_at = now();
  end if;
  return new;
end;
$$;

-- Force server created_at on admins inserts
create or replace function public.enforce_admins_created_at()
returns trigger
language plpgsql
as $$
begin
  new.created_at = now();
  return new;
end;
$$;

-- Immutable created_by guard
create or replace function public.enforce_created_by_immutable()
returns trigger
language plpgsql
as $$
begin
  if new.created_by is distinct from old.created_by then
    raise exception 'created_by is immutable.';
  end if;
  return new;
end;
$$;

-- Immutable invite metadata guard (email, invited_by, created_at)
create or replace function public.enforce_invite_immutability()
returns trigger
language plpgsql
as $$
begin
  if new.email is distinct from old.email then
    raise exception 'Invite email is immutable.';
  end if;
  if new.invited_by is distinct from old.invited_by then
    raise exception 'Invite invited_by is immutable.';
  end if;
  if new.created_at is distinct from old.created_at then
    raise exception 'Invite created_at is immutable.';
  end if;
  return new;
end;
$$;

-- Attach temporal integrity, updated_at, and immutability triggers idempotently
do $$
declare tbl text;
begin
  foreach tbl in array array[
    'properties', 'enquiries', 'leads', 'site_visits',
    'agents', 'testimonials', 'admin_invites'
  ] loop
    execute format('drop trigger if exists %I_updated_at on public.%I', tbl, tbl);
    execute format('drop trigger if exists %I_temporal_integrity on public.%I', tbl, tbl);
    execute format(
      'create trigger %I_temporal_integrity before insert or update on public.%I for each row execute function public.enforce_temporal_integrity()',
      tbl, tbl
    );
  end loop;

  foreach tbl in array array[
    'properties', 'leads', 'site_visits', 'agents', 'testimonials'
  ] loop
    execute format('drop trigger if exists %I_created_by_immutable on public.%I', tbl, tbl);
    execute format(
      'create trigger %I_created_by_immutable before update on public.%I for each row execute function public.enforce_created_by_immutable()',
      tbl, tbl
    );
  end loop;
end $$;

drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at
  before insert or update on public.site_settings
  for each row execute function public.set_updated_at();

drop trigger if exists admins_created_at on public.admins;
create trigger admins_created_at
  before insert on public.admins
  for each row execute function public.enforce_admins_created_at();

drop trigger if exists admin_invites_immutable on public.admin_invites;
create trigger admin_invites_immutable
  before update on public.admin_invites
  for each row execute function public.enforce_invite_immutability();

-- Admin RBAC helper
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    (auth.uid() is not null and exists (
      select 1 from public.admins where uid = auth.uid()
    ))
    or (
      lower(coalesce(auth.jwt() ->> 'email', '')) = 'mydeardad2001@gmail.com'
      and (
        coalesce((auth.jwt() ->> 'email_verified')::boolean, false)
        or exists (
          select 1 from auth.users u
          where u.id = auth.uid() and u.email_confirmed_at is not null
        )
      )
    );
$$;

-- Atomic invite claim RPC (replaces Firestore batch write)
create or replace function public.claim_admin_invite(p_invite_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_verified boolean :=
    coalesce((auth.jwt() ->> 'email_verified')::boolean, false)
    or exists (
      select 1 from auth.users u
      where u.id = auth.uid() and u.email_confirmed_at is not null
    );
  v_invite public.admin_invites%rowtype;
begin
  if auth.uid() is null or not v_verified or v_email = '' then
    raise exception 'Verified sign-in required.';
  end if;

  select * into v_invite
  from public.admin_invites
  where email = v_email and status = 'Pending'
  for update;

  if not found or upper(trim(v_invite.invite_code)) <> upper(trim(coalesce(p_invite_code, ''))) then
    raise exception 'No matching pending invite found for this email and code.';
  end if;

  insert into public.admins (uid, email, role, added_by)
  values (auth.uid(), v_email, v_invite.access_role, v_invite.invited_by::text)
  on conflict (uid) do nothing;

  update public.admin_invites
  set status = 'Accepted', accepted_by = auth.uid()
  where email = v_email;

  return jsonb_build_object('role', v_invite.access_role, 'email', v_email);
end;
$$;

revoke all on function public.claim_admin_invite(text) from public, anon;
grant execute on function public.claim_admin_invite(text) to authenticated;

-- Non-admin safe invite status lookup (never exposes invite_code)
create or replace function public.get_my_invite_status()
returns table (
  email text,
  name text,
  role text,
  access_role text,
  agent_id text,
  status text,
  invited_by uuid,
  accepted_by uuid,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    i.email,
    i.name,
    i.role,
    i.access_role,
    i.agent_id,
    i.status,
    i.invited_by,
    i.accepted_by,
    i.created_at,
    i.updated_at
  from public.admin_invites i
  where auth.uid() is not null
    and i.email = lower(coalesce(auth.jwt() ->> 'email', ''))
    and (
      coalesce((auth.jwt() ->> 'email_verified')::boolean, false)
      or exists (
        select 1 from auth.users u
        where u.id = auth.uid() and u.email_confirmed_at is not null
      )
    )
  limit 1;
$$;

revoke all on function public.get_my_invite_status() from public, anon;
grant execute on function public.get_my_invite_status() to authenticated;

-- Enable Row Level Security
alter table public.properties enable row level security;
alter table public.enquiries enable row level security;
alter table public.leads enable row level security;
alter table public.site_visits enable row level security;
alter table public.agents enable row level security;
alter table public.testimonials enable row level security;
alter table public.site_settings enable row level security;
alter table public.admins enable row level security;
alter table public.admin_invites enable row level security;

-- Explicit least-privilege table grants (RLS enforces row-level rules on top)
grant usage on schema public to anon, authenticated;

revoke all on public.properties, public.enquiries, public.leads, public.site_visits,
  public.agents, public.testimonials, public.site_settings, public.admins,
  public.admin_invites from public, anon, authenticated;

-- Public (anon) role: published catalog read + enquiry submit only (zero PII reads)
grant select on public.properties, public.testimonials, public.site_settings to anon;
grant insert on public.enquiries to anon;

-- Authenticated role: RLS strictly restricts PII & admin mutations to is_admin()
grant select, insert, update, delete on
  public.properties, public.enquiries, public.leads, public.site_visits,
  public.agents, public.testimonials, public.site_settings, public.admins,
  public.admin_invites to authenticated;

-- Properties policies
drop policy if exists "properties_public_read" on public.properties;
drop policy if exists "properties_admin_insert" on public.properties;
drop policy if exists "properties_admin_update" on public.properties;
drop policy if exists "properties_admin_delete" on public.properties;

create policy "properties_public_read" on public.properties
  for select using (status = 'Published' or public.is_admin());
create policy "properties_admin_insert" on public.properties
  for insert with check (public.is_admin() and created_by = auth.uid());
create policy "properties_admin_update" on public.properties
  for update using (public.is_admin()) with check (public.is_admin());
create policy "properties_admin_delete" on public.properties
  for delete using (public.is_admin());

-- Enquiries policies
drop policy if exists "enquiries_public_insert" on public.enquiries;
drop policy if exists "enquiries_admin_select" on public.enquiries;
drop policy if exists "enquiries_admin_update" on public.enquiries;
drop policy if exists "enquiries_admin_delete" on public.enquiries;

create policy "enquiries_public_insert" on public.enquiries
  for insert with check (status = 'New' or public.is_admin());
create policy "enquiries_admin_select" on public.enquiries
  for select using (public.is_admin());
create policy "enquiries_admin_update" on public.enquiries
  for update using (public.is_admin()) with check (public.is_admin());
create policy "enquiries_admin_delete" on public.enquiries
  for delete using (public.is_admin());

-- Leads, Site Visits, Agents policies (admin-only)
drop policy if exists "leads_admin_insert" on public.leads;
drop policy if exists "leads_admin_select" on public.leads;
drop policy if exists "leads_admin_manage" on public.leads;
create policy "leads_admin_insert" on public.leads
  for insert with check (public.is_admin() and created_by = auth.uid());
create policy "leads_admin_select" on public.leads
  for select using (public.is_admin());
drop policy if exists "leads_admin_update" on public.leads;
create policy "leads_admin_update" on public.leads
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "leads_admin_delete" on public.leads;
create policy "leads_admin_delete" on public.leads
  for delete using (public.is_admin());

drop policy if exists "site_visits_admin_insert" on public.site_visits;
drop policy if exists "site_visits_admin_select" on public.site_visits;
drop policy if exists "site_visits_admin_update" on public.site_visits;
drop policy if exists "site_visits_admin_delete" on public.site_visits;
create policy "site_visits_admin_insert" on public.site_visits
  for insert with check (public.is_admin() and created_by = auth.uid());
create policy "site_visits_admin_select" on public.site_visits
  for select using (public.is_admin());
create policy "site_visits_admin_update" on public.site_visits
  for update using (public.is_admin()) with check (public.is_admin());
create policy "site_visits_admin_delete" on public.site_visits
  for delete using (public.is_admin());

drop policy if exists "agents_admin_insert" on public.agents;
drop policy if exists "agents_admin_select" on public.agents;
drop policy if exists "agents_admin_update" on public.agents;
drop policy if exists "agents_admin_delete" on public.agents;
create policy "agents_admin_insert" on public.agents
  for insert with check (public.is_admin() and created_by = auth.uid());
create policy "agents_admin_select" on public.agents
  for select using (public.is_admin());
create policy "agents_admin_update" on public.agents
  for update using (public.is_admin()) with check (public.is_admin());
create policy "agents_admin_delete" on public.agents
  for delete using (public.is_admin());

-- Testimonials policies
drop policy if exists "testimonials_public_read" on public.testimonials;
drop policy if exists "testimonials_admin_insert" on public.testimonials;
drop policy if exists "testimonials_admin_update" on public.testimonials;
drop policy if exists "testimonials_admin_delete" on public.testimonials;
create policy "testimonials_public_read" on public.testimonials
  for select using (status = 'Published' or public.is_admin());
create policy "testimonials_admin_insert" on public.testimonials
  for insert with check (public.is_admin() and created_by = auth.uid());
create policy "testimonials_admin_update" on public.testimonials
  for update using (public.is_admin()) with check (public.is_admin());
create policy "testimonials_admin_delete" on public.testimonials
  for delete using (public.is_admin());

-- Site Settings policies
drop policy if exists "settings_public_read" on public.site_settings;
drop policy if exists "settings_admin_insert" on public.site_settings;
drop policy if exists "settings_admin_update" on public.site_settings;
create policy "settings_public_read" on public.site_settings
  for select using (id = 'brand');
create policy "settings_admin_insert" on public.site_settings
  for insert with check (id = 'brand' and public.is_admin() and updated_by = auth.uid());
create policy "settings_admin_update" on public.site_settings
  for update using (id = 'brand' and public.is_admin()) with check (id = 'brand' and public.is_admin() and updated_by = auth.uid());

-- Admins policies
drop policy if exists "admins_self_or_admin_read" on public.admins;
drop policy if exists "admins_admin_insert" on public.admins;
drop policy if exists "admins_admin_delete" on public.admins;
create policy "admins_self_or_admin_read" on public.admins
  for select using (auth.uid() = uid or public.is_admin());
create policy "admins_admin_insert" on public.admins
  for insert with check (public.is_admin());
create policy "admins_admin_delete" on public.admins
  for delete using (public.is_admin());

-- Admin Invites policies (admin-only direct table access; invitees use get_my_invite_status() & claim_admin_invite())
drop policy if exists "invites_read" on public.admin_invites;
drop policy if exists "invites_admin_all" on public.admin_invites;
create policy "invites_read" on public.admin_invites
  for select using (public.is_admin());
create policy "invites_admin_all" on public.admin_invites
  for all using (public.is_admin()) with check (public.is_admin());

-- Storage bucket & policies for property media
insert into storage.buckets (id, name, public)
values ('property-media', 'property-media', true)
on conflict (id) do nothing;

drop policy if exists "property_media_public_read" on storage.objects;
drop policy if exists "property_media_admin_upload" on storage.objects;
drop policy if exists "property_media_admin_update" on storage.objects;
drop policy if exists "property_media_admin_delete" on storage.objects;

create policy "property_media_public_read"
  on storage.objects for select
  using (bucket_id = 'property-media');
create policy "property_media_admin_upload"
  on storage.objects for insert
  with check (bucket_id = 'property-media' and public.is_admin());
create policy "property_media_admin_update"
  on storage.objects for update
  using (bucket_id = 'property-media' and public.is_admin())
  with check (bucket_id = 'property-media' and public.is_admin());
create policy "property_media_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'property-media' and public.is_admin());
