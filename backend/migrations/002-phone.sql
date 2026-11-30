-- Pickup Trucks USA — WhatsApp code sign-in: link profiles to phone numbers.
-- Run this in the Supabase SQL Editor if you already ran backend/schema.sql
-- before this file existed. Fresh installs get the column from schema.sql.
-- Safe to re-run.
alter table public.profiles add column if not exists phone text unique;

