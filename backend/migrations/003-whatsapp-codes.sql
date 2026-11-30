-- Pickup Trucks USA — WhatsApp code sign-in: one-time codes.
-- Run this in the Supabase SQL Editor if you already ran backend/schema.sql
-- before this file existed. Fresh installs get the table from schema.sql.
-- Safe to re-run.
--
-- Codes are stored as SHA256 hashes, never in plain text. A code is
-- single-use (used = true once verified), expires after 10 minutes, and
-- allows 5 verify attempts. Row Level Security is on with no public
-- policies, so only the service role key (the server) can read or write
-- this table — the browser never touches it.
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

alter table public.whatsapp_codes enable row level security;

