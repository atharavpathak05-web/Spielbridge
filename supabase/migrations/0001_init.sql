-- Spielbridge: initial schema
-- Run in Supabase (EU / Frankfurt region): SQL Editor -> paste -> Run,
-- or `supabase db push` with the Supabase CLI.

create extension if not exists "pgcrypto";

-- ---------- Types ----------
create type public.user_role as enum ('player', 'admin');

create type public.pipeline_stage as enum (
  'enquiry',        -- signed up / sent an enquiry
  'paid',           -- bought the Pathway Plan
  'plan_sent',      -- founders delivered the plan
  'applying',       -- applying to universities / programmes
  'enrolled',       -- admission or visa confirmed
  'club_matched',   -- placed with an amateur club
  'closed'          -- dropped out / not a fit
);

create type public.route_type as enum ('study', 'ausbildung', 'skilled_work');

create type public.order_status as enum ('pending', 'paid', 'refunded', 'failed');

-- ---------- Profiles (one per login) ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'player',
  email text not null,
  full_name text,
  phone text,
  date_of_birth date,
  home_city text,
  home_state text,
  -- football
  position text,
  playing_level text,          -- e.g. district, state, I-League 2, college
  current_club text,
  highlight_video_url text,
  -- education
  highest_qualification text,  -- e.g. 12th, B.Com, B.Tech
  field_of_study text,
  graduation_year int,
  english_level text,          -- e.g. IELTS 6.5
  german_level text,           -- e.g. none, A1, A2, B1
  -- plan
  target_route public.route_type not null default 'study',
  target_intake text,          -- e.g. Winter 2027
  budget_eur int,
  stage public.pipeline_stage not null default 'enquiry',
  -- consent (GDPR)
  consent_privacy_at timestamptz,
  consent_marketing boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint adult_only check (
    date_of_birth is null or date_of_birth <= (current_date - interval '18 years')
  )
);

-- ---------- Founder notes on a player (admins only) ----------
create table public.player_notes (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

-- ---------- Uploaded documents (files live in Storage bucket "documents") ----------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,          -- passport, marksheet, degree, cv, language_cert, other
  storage_path text not null,  -- "<player_id>/<uuid>-<filename>"
  file_name text not null,
  created_at timestamptz not null default now()
);

-- ---------- Paid offers ----------
create table public.products (
  id text primary key,         -- e.g. 'pathway_plan'
  name text not null,
  description text,
  price_cents int not null,
  currency text not null default 'eur',
  active boolean not null default true
);

insert into public.products (id, name, description, price_cents) values
  ('pathway_plan', 'Pathway Plan',
   'Personal study + football plan for Germany: programme shortlist, document checklist, timeline and Berlin club options.',
   9900);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles (id) on delete cascade,
  product_id text not null references public.products (id),
  amount_cents int not null,
  currency text not null,
  status public.order_status not null default 'pending',
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- ---------- Public enquiries (no account needed) ----------
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  route public.route_type,
  message text,
  consent_privacy_at timestamptz not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Catalogue: amateur clubs ----------
create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  district text,               -- Berlin Bezirk, e.g. Neukölln
  address text,
  league text,                 -- e.g. Berlin-Liga, Landesliga, Bezirksliga, Kreisliga
  website text,
  contact_email text,
  training_days text,          -- e.g. "Tue, Thu 19:00-20:30"
  accepts_international boolean,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (name)
);

-- ---------- Catalogue: study programmes ----------
create table public.programmes (
  id uuid primary key default gen_random_uuid(),
  route public.route_type not null default 'study',
  title text not null,
  institution text not null,
  city text not null default 'Berlin',
  degree text,                 -- Bachelor, Master, Ausbildung
  language text,               -- English, German
  tuition_eur_per_semester int,
  application_deadline text,
  requirements text,
  url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Helpers ----------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Players may not change their own role or stage.
create or replace function public.guard_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    new.role = old.role;
    new.stage = old.stage;
  end if;
  return new;
end;
$$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_fields();

-- Create a profile row automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, consent_privacy_at)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    case when (new.raw_user_meta_data ->> 'consent_privacy') = 'true' then now() end
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles     enable row level security;
alter table public.player_notes enable row level security;
alter table public.documents    enable row level security;
alter table public.products     enable row level security;
alter table public.orders       enable row level security;
alter table public.enquiries    enable row level security;
alter table public.clubs        enable row level security;
alter table public.programmes   enable row level security;

-- profiles
create policy "own profile read"    on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update"  on public.profiles for update using (id = auth.uid() or public.is_admin());

-- notes: admins only
create policy "admin notes" on public.player_notes for all using (public.is_admin()) with check (public.is_admin());

-- documents
create policy "own docs read"   on public.documents for select using (player_id = auth.uid() or public.is_admin());
create policy "own docs insert" on public.documents for insert with check (player_id = auth.uid());
create policy "own docs delete" on public.documents for delete using (player_id = auth.uid() or public.is_admin());

-- products: anyone can read active ones
create policy "products public" on public.products for select using (active or public.is_admin());

-- orders: read own; writes happen only on the server with the service key
create policy "own orders read" on public.orders for select using (player_id = auth.uid() or public.is_admin());

-- enquiries: inserted by the server; admins read/update
create policy "admin enquiries" on public.enquiries for all using (public.is_admin()) with check (public.is_admin());

-- catalogue: public read, admin write
create policy "clubs public"      on public.clubs for select using (active or public.is_admin());
create policy "clubs admin"       on public.clubs for all using (public.is_admin()) with check (public.is_admin());
create policy "programmes public" on public.programmes for select using (active or public.is_admin());
create policy "programmes admin"  on public.programmes for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Storage: private "documents" bucket ----------
insert into storage.buckets (id, name, public) values ('documents', 'documents', false)
  on conflict (id) do nothing;

create policy "own files read" on storage.objects for select
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "own files upload" on storage.objects for insert
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files delete" on storage.objects for delete
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
