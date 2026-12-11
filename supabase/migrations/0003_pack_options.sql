-- =====================================================================
-- The Root Story — pack options
-- Snacks now sell in packs of 2, 3 or 4 (no single 100g packs), plus
-- combos. Each pack option is its own product; pack_count says how many
-- 100g packs it holds. Options with the same name, flavour tag and
-- category show on the site as one card with a Pack of 2 / 3 / 4 picker.
-- Run after 0002_snack_range.sql and before seed.sql. Safe to re-run.
-- =====================================================================

alter table public.products
  add column if not exists pack_count smallint not null default 1;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_pack_count_check') then
    alter table public.products
      add constraint products_pack_count_check check (pack_count between 1 and 12);
  end if;
end
$$;
