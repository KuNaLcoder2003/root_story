-- =====================================================================
-- The Root Story — the snack range
-- Adds the jowar puffs category and the sage (spinach) pack colour.
-- Run after 0001_init.sql, in Supabase → SQL Editor, and before seed.sql.
-- Safe to re-run.
-- =====================================================================

alter type public.product_category add value if not exists 'puffs';
alter type public.product_tone add value if not exists 'sage';
