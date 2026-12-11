-- =====================================================================
-- The Root Story — makhana
-- Adds the makhana category for the coming-soon makhana range.
-- Run after 0003_pack_options.sql and before seed.sql. Safe to re-run.
-- =====================================================================

alter type public.product_category add value if not exists 'makhana';
