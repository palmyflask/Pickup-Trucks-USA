-- Pickup Trucks USA — Telegram sign-in: link profiles to Telegram ids.
-- Run this in the Supabase SQL Editor if you already ran backend/schema.sql
-- before this file existed. Fresh installs get the column from schema.sql.
-- Safe to re-run.
alter table public.profiles add column if not exists telegram_id bigint unique;
