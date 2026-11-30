-- ============================================================================
-- Pickup Trucks USA — Supabase / Postgres schema
-- ============================================================================
-- Run this ONCE in the Supabase SQL Editor (Dashboard -> SQL Editor ->
-- New query, paste, Run). It creates the tables, Row Level Security (RLS)
-- policies, the profile trigger, and seeds the 11 manufacturers and 26
-- trucks the site already shows.
--
-- HONESTY NOTE: tow / payload are the max factory ratings the site already
-- publishes, NOT verified per-trim specs. They are seeded with
-- verified = false and a source note saying so. Do not mark them verified
-- until a manufacturer source confirms each one.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------- helpers ----------
-- True when the signed-in user is an admin. SECURITY DEFINER so it can read
-- profiles even though RLS is on (avoids infinite recursion in policies).
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_admin = true
  );
$$;

-- ---------- profiles ----------
-- One row per auth user. Created automatically by the trigger below.
-- is_admin is false for everyone until the owner sets it in SQL (see SETUP.md).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text,
  telegram_id bigint unique,
  phone text unique,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- manufacturers ----------
create table if not exists public.manufacturers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  tag text,
  meta text,
  models text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- trucks ----------
-- Mirrors the site's existing truck data exactly: name, brand, size class,
-- fuel, max towing (tow), max payload, photo, alt text, note, "known for".
-- No horsepower, torque, trim, cab, bed, MSRP or color columns are invented;
-- those fields do not exist until verified data is added.
create table if not exists public.trucks (
  id uuid primary key default gen_random_uuid(),
  manufacturer_id uuid references public.manufacturers (id) on delete set null,
  name text not null,
  brand text not null,
  cls text not null check (cls in ('Compact', 'Midsize', 'Full-size', 'Heavy Duty', 'Electric')),
  fuel text not null,
  tow integer,
  payload integer,
  img text,
  alt text,
  note text,
  best text,
  verified boolean not null default false,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (manufacturer_id, name)
);
create index if not exists trucks_brand_idx on public.trucks (brand);
create index if not exists trucks_cls_idx on public.trucks (cls);

-- ---------- colors (GFP Truck Color Vault) ----------
-- VERIFIED and UNVERIFIED colors are kept strictly separate via the status
-- column; the frontend must never mix them in one list.
create table if not exists public.colors (
  id uuid primary key default gen_random_uuid(),
  manufacturer_id uuid references public.manufacturers (id) on delete set null,
  model text,
  year integer,
  color_name text not null,
  paint_code text,
  category text,
  sample_url text,
  reference_url text,
  source text,
  status text not null default 'unverified' check (status in ('verified', 'unverified')),
  submitted_by uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists colors_status_idx on public.colors (status);

-- ---------- wheels ----------
create table if not exists public.wheels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text,
  diameter_min integer,
  diameter_max integer,
  finish text,
  bolt_patterns text[],
  price_min numeric,
  price_max numeric,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- gallery items ----------
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text,
  category text,
  image_url text,
  caption text,
  credit text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- videos ----------
-- YouTube embeds / links only. Never re-host videos.
-- source is e.g. 'Gabe Farrell Productions' for the featured channel.
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  youtube_url text not null,
  youtube_id text,
  source text,
  description text,
  created_at timestamptz not null default now()
);

-- ---------- saved trucks (per user) ----------
create table if not exists public.saved_trucks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  truck_id uuid not null references public.trucks (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, truck_id)
);

-- ---------- saved comparisons (per user) ----------
create table if not exists public.saved_comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text,
  truck_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- saved builds (per user) ----------
-- config is a JSON object describing the build (lift, wheels, tires, ...).
create table if not exists public.saved_builds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  truck_id uuid references public.trucks (id) on delete set null,
  config jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- favorites (per user) ----------
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_type text not null check (item_type in ('truck', 'video', 'gallery', 'color')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

-- ---------- community chat messages ----------
-- Public chat on the site. Anyone can read; only signed-in users can post.
-- author is the display name (or email prefix) captured at post time so
-- reads never need a profile join.
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  author text not null,
  message text not null check (char_length(message) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_created_idx on public.chat_messages (created_at);

-- ---------- support messages (help desk) ----------
-- Anyone can send one (signed-in users get user_id set; visitors leave an
-- email so an admin can reply). Only admins can read all of them; a user
-- can read only their own.
create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  email text,
  message text not null check (char_length(message) between 1 and 2000),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists support_messages_status_idx on public.support_messages (status);
create index if not exists support_messages_created_idx on public.support_messages (created_at);

-- ---------- whatsapp codes (WhatsApp code sign-in) ----------
-- One-time 6-digit codes, stored only as SHA256 hashes. A code is
-- single-use (used = true once verified), expires after 10 minutes, and
-- allows 5 verify attempts. No public policies below: only the service
-- role key (the server) can read or write this table — the browser never
-- touches it.
create table if not exists public.whatsapp_codes (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists whatsapp_codes_phone_idx on public.whatsapp_codes (phone);

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.manufacturers enable row level security;
alter table public.trucks enable row level security;
alter table public.colors enable row level security;
alter table public.wheels enable row level security;
alter table public.gallery_items enable row level security;
alter table public.videos enable row level security;
alter table public.saved_trucks enable row level security;
alter table public.saved_comparisons enable row level security;
alter table public.saved_builds enable row level security;
alter table public.favorites enable row level security;
alter table public.chat_messages enable row level security;
alter table public.support_messages enable row level security;
alter table public.whatsapp_codes enable row level security;

-- profiles: read your own row (or any row if you are an admin); update your own.
create policy "profiles: read own or admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "profiles: update own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Content tables: anyone (including logged-out visitors) can read;
-- only admins can insert, update or delete.
create policy "manufacturers: public read" on public.manufacturers for select using (true);
create policy "manufacturers: admin write" on public.manufacturers for all using (public.is_admin()) with check (public.is_admin());
create policy "trucks: public read" on public.trucks for select using (true);
create policy "trucks: admin write" on public.trucks for all using (public.is_admin()) with check (public.is_admin());
create policy "colors: public read" on public.colors for select using (true);
create policy "colors: admin write" on public.colors for all using (public.is_admin()) with check (public.is_admin());
create policy "wheels: public read" on public.wheels for select using (true);
create policy "wheels: admin write" on public.wheels for all using (public.is_admin()) with check (public.is_admin());
create policy "gallery_items: public read" on public.gallery_items for select using (true);
create policy "gallery_items: admin write" on public.gallery_items for all using (public.is_admin()) with check (public.is_admin());
create policy "videos: public read" on public.videos for select using (true);
create policy "videos: admin write" on public.videos for all using (public.is_admin()) with check (public.is_admin());

-- Saved data: a user can only ever touch their own rows.
create policy "saved_trucks: owner only" on public.saved_trucks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "saved_comparisons: owner only" on public.saved_comparisons for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "saved_builds: owner only" on public.saved_builds for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "favorites: owner only" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Community chat: anyone can read; only signed-in users can post,
-- and only as themselves.
create policy "chat_messages: public read" on public.chat_messages for select using (true);
create policy "chat_messages: signed-in post" on public.chat_messages for insert with check (user_id = auth.uid());

-- Help desk: anyone can send a message; only admins can read all of them;
-- a signed-in user can read only their own.
create policy "support_messages: anyone can send" on public.support_messages for insert with check (true);
create policy "support_messages: admin read all" on public.support_messages for select using (public.is_admin());
create policy "support_messages: read own" on public.support_messages for select using (user_id = auth.uid());

-- ============================================================================
-- Seed data (generated from data/manufacturers.json + data/trucks.json)
-- Re-running the seed is safe: ON CONFLICT DO NOTHING keeps existing rows.
-- ============================================================================

-- Manufacturers (11)
insert into public.manufacturers (id, name, tag, meta, models, note) values ('6ef29957-fa6a-56f8-835d-2d173af63714', 'Ford', 'American · Est. 1903', 'Dearborn, Michigan — Ford Motor Company', 'Maverick · Ranger · F-150 · F-150 Lightning · Super Duty', 'The F-Series has been America''s best-selling truck line for nearly five decades.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('cf11414b-96af-5ed8-9160-d4b52f0e9aa8', 'Chevrolet', 'American · Est. 1911', 'Detroit, Michigan — General Motors', 'Colorado · Silverado 1500 · Silverado HD · Silverado EV', 'Chevy built some of the first factory pickups and still fields a truck in every class.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('b3621783-6253-5fed-8cfd-270763325ac9', 'GMC', 'American · Est. 1911', 'Detroit, Michigan — General Motors', 'Canyon · Sierra 1500 · Sierra HD · Sierra EV · Hummer EV', 'GM''s premium truck brand — Denali luxury up top, and the electric Hummer flagship.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('8c1557d4-74c7-582a-bf6a-4223c141ae78', 'Ram', 'American · Est. 2010*', 'Auburn Hills, Michigan — Stellantis', 'Ram 1500 · Ram 2500 · Ram 3500', 'Split from Dodge in 2010 to focus purely on trucks. Famous for Cummins diesel torque. *Ram trucks date to the Dodge era, decades earlier.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('a9584623-294c-55a5-a905-735af40b7323', 'Toyota', 'Japanese · US-built', 'US HQ Plano, Texas — Tundra built in San Antonio, TX', 'Tacoma · Tundra', 'The Tacoma owns the midsize class, and both Toyota trucks are assembled in Texas.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('3963a08e-32b6-5c6f-a39a-2ab2491949e8', 'Nissan', 'Japanese · US-built', 'US HQ Franklin, Tennessee — Frontier built in Canton, MS', 'Frontier · Titan (through 2024)', 'The Frontier carries Nissan''s truck line forward with a standard V6 and honest, simple spec.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('5a319182-92c8-5b39-8e7b-2a7e30910303', 'Honda', 'Japanese · US-built', 'Ridgeline built in Lincoln, Alabama', 'Ridgeline', 'One truck, done Honda''s way: unibody comfort, a dual-action tailgate, and an in-bed trunk.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('f438b72d-edea-5e17-a03b-0c324057bb58', 'Hyundai', 'Korean · US-built', 'Santa Cruz built in Montgomery, Alabama', 'Santa Cruz', 'Hyundai''s ''Sport Adventure Vehicle'' — a Tucson-based unibody pickup with a lockable in-bed trunk.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('03a11351-8355-5ceb-acea-0c915d953317', 'Jeep', 'American · Est. 1941', 'Toledo, Ohio — Stellantis', 'Gladiator', 'A Wrangler with a bed: removable top and doors, solid axles, and serious trail hardware.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('2dbe66f2-677f-50a6-a3bb-df1f9d766ec4', 'Rivian', 'American EV · Est. 2009', 'Irvine, California — built in Normal, Illinois', 'R1T', 'The first modern electric adventure truck, with a gear tunnel and camp kitchen roots.') on conflict (name) do nothing;
insert into public.manufacturers (id, name, tag, meta, models, note) values ('6125b907-b156-573f-ab48-a2a954eaa131', 'Tesla', 'American EV · Est. 2003', 'Austin, Texas — Cybertruck built at Giga Texas', 'Cybertruck', 'Stainless steel, steer-by-wire, and the most polarizing shape ever put on a pickup.') on conflict (name) do nothing;

-- Trucks (26) — tow/payload are max factory ratings, verified = false.
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('6ef29957-fa6a-56f8-835d-2d173af63714', 'Ford Maverick', 'Ford', 'Compact', 'Hybrid / Gas', 4000, 1500, 'images/image-02.jpg', 'Light blue Ford Maverick compact pickup truck driving on a road', NULL, 'The affordable, 40-mpg-hybrid city truck with a bed for weekend projects.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('f438b72d-edea-5e17-a03b-0c324057bb58', 'Hyundai Santa Cruz', 'Hyundai', 'Compact', 'Gas / Turbo Gas', 5000, 1410, 'images/image-03.jpg', 'Gray-green Hyundai Santa Cruz compact pickup truck in a desert landscape at sunset', NULL, 'The Maverick''s only direct rival — SUV comfort, a lockable bed cover, and up to 5,000 lb towing with the turbo engine.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('5a319182-92c8-5b39-8e7b-2a7e30910303', 'Honda Ridgeline', 'Honda', 'Midsize', 'Gas V6', 5000, 1583, NULL, NULL, NULL, 'The smoothest-riding truck on sale — unibody, with an in-bed trunk and dual-action tailgate.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('3963a08e-32b6-5c6f-a39a-2ab2491949e8', 'Nissan Frontier', 'Nissan', 'Midsize', 'Gas V6', 7150, 1620, NULL, NULL, NULL, 'A back-to-basics midsize with a standard 310-hp V6 and a PRO-4X off-road trim.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('a9584623-294c-55a5-a905-735af40b7323', 'Toyota Tacoma', 'Toyota', 'Midsize', 'Turbo / Hybrid', 6500, 1705, 'images/image-04.jpg', 'Silver Toyota Tacoma pickup truck on a dirt road with mountains behind it', NULL, 'The midsize sales king — legendary resale and the TRD Pro / Trailhunter off-road trims.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('6ef29957-fa6a-56f8-835d-2d173af63714', 'Ford Ranger', 'Ford', 'Midsize', 'Turbo Gas', 7500, 1805, NULL, NULL, NULL, 'Global-proven midsize; the Ranger Raptor brings Baja-ready suspension to the class.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('cf11414b-96af-5ed8-9160-d4b52f0e9aa8', 'Chevrolet Colorado', 'Chevrolet', 'Midsize', 'Turbo Gas', 7700, 1684, NULL, NULL, NULL, 'One strong turbo engine across the range, plus the rock-crawling ZR2 Bison.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('b3621783-6253-5fed-8cfd-270763325ac9', 'GMC Canyon', 'GMC', 'Midsize', 'Turbo Gas', 7700, 1640, NULL, NULL, NULL, 'The Colorado''s upscale twin, with the AT4X for trails and Denali for the highway.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('03a11351-8355-5ceb-acea-0c915d953317', 'Jeep Gladiator', 'Jeep', 'Midsize', 'Gas V6', 7700, 1725, 'images/image-05.jpg', 'Red Jeep Gladiator pickup truck driving on a dusty desert trail', NULL, 'The only convertible pickup — roof and doors come off, solid axles stay on.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('3963a08e-32b6-5c6f-a39a-2ab2491949e8', 'Nissan Titan', 'Nissan', 'Full-size', 'Gas V8', 9660, 1710, NULL, NULL, 'Final model year: 2024', 'A traditional V8 full-sizer, sold through 2024 — a used-market favorite for value.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('2dbe66f2-677f-50a6-a3bb-df1f9d766ec4', 'Rivian R1T', 'Rivian', 'Electric', 'Electric', 11000, 1764, 'images/image-06.jpg', 'Silver Rivian R1T electric pickup truck in a desert landscape', NULL, 'Quad- and dual-motor adventure truck with a gear tunnel and up to ~420 miles of range.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('6125b907-b156-573f-ab48-a2a954eaa131', 'Tesla Cybertruck', 'Tesla', 'Electric', 'Electric', 11000, 2500, 'images/image-07.jpg', 'Tesla Cybertruck electric pickup in dramatic studio lighting', NULL, 'Stainless-steel wedge with steer-by-wire, a powered tonneau, and supercar-quick Cyberbeast trim.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('8c1557d4-74c7-582a-bf6a-4223c141ae78', 'Ram 1500', 'Ram', 'Full-size', 'Turbo Gas / Hybrid', 11550, 2300, 'images/image-08.jpg', 'Silver Ram 1500 pickup truck on gravel at sunset', NULL, 'The luxury ride of the class — coil springs, Hurricane turbo power, and the supercharged TRX legacy.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('a9584623-294c-55a5-a905-735af40b7323', 'Toyota Tundra', 'Toyota', 'Full-size', 'Twin-Turbo / Hybrid', 12000, 1940, NULL, NULL, NULL, 'Twin-turbo V6 or i-FORCE MAX hybrid power, built in San Antonio, Texas.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('cf11414b-96af-5ed8-9160-d4b52f0e9aa8', 'Chevrolet Silverado EV', 'Chevrolet', 'Electric', 'Electric', 12500, 1800, NULL, NULL, NULL, 'GM''s Ultium electric truck with a Multi-Flex Midgate and up to ~478 miles of range.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('b3621783-6253-5fed-8cfd-270763325ac9', 'GMC Sierra 1500', 'GMC', 'Full-size', 'Gas / Diesel', 13200, 2230, 'images/image-09.jpg', 'Dark green GMC Sierra Denali pickup truck with mountains in the background', NULL, 'Silverado mechanicals with Denali luxury, a carbon-fiber bed option, and Duramax diesel economy.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('cf11414b-96af-5ed8-9160-d4b52f0e9aa8', 'Chevrolet Silverado 1500', 'Chevrolet', 'Full-size', 'Gas / Diesel', 13300, 2280, 'images/image-10.jpg', 'Dark blue Chevrolet Silverado pickup truck driving on a road with hills behind it', NULL, 'America''s #2 truck — four engines including a diesel, and the off-road ZR2.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('6ef29957-fa6a-56f8-835d-2d173af63714', 'Ford F-150', 'Ford', 'Full-size', 'Gas / Hybrid / Diesel*', 13500, 2445, 'images/image-11.jpg', 'Gray Ford F-150 pickup truck parked in a grassy field', NULL, 'The best-selling vehicle in America. Hybrid Pro Power Onboard can run your house; Raptor R runs the desert. *Diesel in earlier years.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('6ef29957-fa6a-56f8-835d-2d173af63714', 'Ford F-150 Lightning', 'Ford', 'Electric', 'Electric', 10000, 2235, NULL, NULL, NULL, 'The F-150, electrified — huge frunk, home backup power, and familiar truck manners.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('b3621783-6253-5fed-8cfd-270763325ac9', 'GMC Hummer EV Pickup', 'GMC', 'Electric', 'Electric', 8500, 1300, NULL, NULL, NULL, '1,000-hp electric supertruck with CrabWalk four-wheel steering and removable roof panels.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('b3621783-6253-5fed-8cfd-270763325ac9', 'GMC Sierra EV', 'GMC', 'Electric', 'Electric', 12500, 1800, NULL, NULL, NULL, 'Denali-grade electric flagship sharing the Silverado EV''s Ultium platform and Midgate.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('8c1557d4-74c7-582a-bf6a-4223c141ae78', 'Ram 2500', 'Ram', 'Heavy Duty', 'Gas / Cummins Diesel', 20000, 4050, NULL, NULL, NULL, 'Cummins diesel with 1,075 lb-ft and the plushest heavy-duty interior in the business.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('6ef29957-fa6a-56f8-835d-2d173af63714', 'Ford Super Duty', 'Ford', 'Heavy Duty', 'Gas / Power Stroke Diesel', 40000, 8000, NULL, NULL, NULL, 'F-250 through F-450 — the heavy-duty benchmark, up to 40,000 lb gooseneck towing on the F-450.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('cf11414b-96af-5ed8-9160-d4b52f0e9aa8', 'Chevrolet Silverado HD', 'Chevrolet', 'Heavy Duty', 'Gas / Duramax Diesel', 36000, 7226, NULL, NULL, NULL, '2500HD and 3500HD with Duramax diesel and Allison-branded 10-speed automatic.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('b3621783-6253-5fed-8cfd-270763325ac9', 'GMC Sierra HD', 'GMC', 'Heavy Duty', 'Gas / Duramax Diesel', 36000, 7226, NULL, NULL, NULL, 'The Denali Ultimate of heavy duty — same 36,000-lb max tow as its Chevy twin, plus luxury.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
insert into public.trucks (manufacturer_id, name, brand, cls, fuel, tow, payload, img, alt, note, best, verified, source) values ('8c1557d4-74c7-582a-bf6a-4223c141ae78', 'Ram 3500', 'Ram', 'Heavy Duty', 'Gas / Cummins Diesel', 36610, 7590, NULL, NULL, NULL, 'The towing king of the Ram line — high-output Cummins and dually stability for fifth-wheels.', false, 'Max factory ratings for recent model years (site data) — not verified per-trim') on conflict (manufacturer_id, name) do nothing;
