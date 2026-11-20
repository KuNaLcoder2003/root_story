-- =====================================================================
-- The Root Story — initial schema
-- Run in Supabase → SQL Editor (or `supabase db push`). Safe to re-run.
-- Money is stored in paise (integer). ₹349 = 34900.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------

do $$ begin
  create type public.user_role as enum ('customer', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_status as enum ('draft', 'waitlist', 'live', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_category as enum ('creamy', 'crunchy', 'flavoured', 'edamame', 'chips', 'box');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_tone as enum ('mustard', 'blue', 'rose', 'green');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum (
    'pending_payment', 'payment_failed', 'paid', 'packed', 'shipped',
    'out_for_delivery', 'delivered', 'cancelled', 'refunded'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Profiles (one per auth user)
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  role public.user_role not null default 'customer',
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Is the current request from an admin? SECURITY DEFINER so RLS policies
-- can call it without recursing into the profiles policies.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Create a profile whenever someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in step when a user changes their email
create or replace function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Customers can't promote themselves: only admins, the service role or
-- the SQL editor (postgres) may change role or email on a profile.
create or replace function public.guard_profile_columns()
returns trigger language plpgsql as $$
begin
  if (new.role is distinct from old.role or new.email is distinct from old.email)
     and current_user in ('authenticated', 'anon')
     and not public.is_admin() then
    raise exception 'Not allowed to change role or email' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_columns();

-- ---------------------------------------------------------------------
-- Addresses
-- ---------------------------------------------------------------------

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home' check (char_length(label) between 1 and 40),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1 text not null check (char_length(line1) between 3 and 200),
  line2 text check (line2 is null or char_length(line2) <= 200),
  landmark text check (landmark is null or char_length(landmark) <= 120),
  city text not null check (char_length(city) between 2 and 80),
  state text not null check (char_length(state) between 2 and 80),
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists addresses_user_idx on public.addresses (user_id);
create unique index if not exists addresses_one_default on public.addresses (user_id) where is_default;
drop trigger if exists addresses_updated_at on public.addresses;
create trigger addresses_updated_at before update on public.addresses
  for each row execute function public.set_updated_at();

-- Setting a default clears the previous one in the same statement
create or replace function public.addresses_single_default()
returns trigger language plpgsql as $$
begin
  if new.is_default then
    update public.addresses set is_default = false
      where user_id = new.user_id and id <> new.id and is_default;
  end if;
  return new;
end $$;

drop trigger if exists addresses_default on public.addresses;
create trigger addresses_default before insert or update of is_default on public.addresses
  for each row execute function public.addresses_single_default();

-- ---------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 120),
  category public.product_category not null,
  status public.product_status not null default 'draft',
  tag text not null default '' check (char_length(tag) <= 40),
  tone public.product_tone not null default 'mustard',
  note text not null default '' check (char_length(note) <= 240),
  description text not null default '' check (char_length(description) <= 4000),
  size_label text not null default '' check (char_length(size_label) <= 40),
  price_paise integer not null check (price_paise > 0),
  compare_at_paise integer check (compare_at_paise is null or compare_at_paise > 0),
  stock integer not null default 0,
  rating numeric(2,1) check (rating is null or rating between 0 and 5),
  ingredients text not null default '' check (char_length(ingredients) <= 1000),
  facts jsonb not null default '[]'::jsonb check (jsonb_typeof(facts) = 'array'),
  launch_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_status_idx on public.products (status, category, sort_order);
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  -- Either a full URL, a site path (/images/...), or a path inside the
  -- "product-images" storage bucket.
  path text not null,
  alt text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists product_images_product_idx on public.product_images (product_id, position);

-- People waiting for a "coming soon" product
create table if not exists public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id, email)
);

create index if not exists waitlist_product_idx on public.waitlist_entries (product_id);

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------

create sequence if not exists public.order_number_seq start 1001;
create sequence if not exists public.invoice_number_seq start 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique
    default ('RS-' || to_char(now(), 'YYMM') || '-' || lpad(nextval('public.order_number_seq')::text, 6, '0')),
  user_id uuid references auth.users (id) on delete set null,
  customer_email text not null,
  status public.order_status not null default 'pending_payment',
  subtotal_paise integer not null check (subtotal_paise >= 0),
  shipping_paise integer not null default 0 check (shipping_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0),
  total_paise integer not null check (total_paise > 0),
  currency text not null default 'INR',
  shipping_address jsonb not null,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  paid_at timestamptz,
  invoice_number text unique,
  courier text,
  tracking_number text,
  tracking_url text,
  needs_attention boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total_paise = subtotal_paise + shipping_paise - discount_paise)
);

create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  product_slug text not null,
  size_label text not null default '',
  image_path text,
  unit_price_paise integer not null check (unit_price_paise > 0),
  quantity integer not null check (quantity between 1 and 20),
  line_total_paise integer not null,
  check (line_total_paise = unit_price_paise * quantity)
);

create index if not exists order_items_order_idx on public.order_items (order_id);

-- Timeline shown on the tracking page
create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  note text check (note is null or char_length(note) <= 500),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists order_events_order_idx on public.order_events (order_id, created_at);

-- "Get the next flavour first" sign-ups (phone or email)
create table if not exists public.drop_subscribers (
  id uuid primary key default gen_random_uuid(),
  contact text not null unique check (char_length(contact) between 5 and 120),
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Razorpay webhook deliveries already processed (makes retries harmless)
create table if not exists public.payment_events (
  id text primary key,
  event text not null,
  payload jsonb not null,
  received_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Order state machine (mirrors src/lib/order-status.ts)
-- ---------------------------------------------------------------------

create or replace function public.order_transition_allowed(from_status public.order_status, to_status public.order_status)
returns boolean language sql immutable as $$
  select case from_status
    when 'pending_payment'  then to_status in ('paid', 'payment_failed', 'cancelled')
    when 'payment_failed'   then to_status in ('paid', 'cancelled')
    when 'paid'             then to_status in ('packed', 'cancelled', 'refunded')
    when 'packed'           then to_status in ('shipped', 'cancelled')
    when 'shipped'          then to_status in ('out_for_delivery', 'delivered')
    when 'out_for_delivery' then to_status in ('delivered')
    when 'delivered'        then to_status in ('refunded')
    else false
  end;
$$;

-- Admin moves an order along (packed → shipped → …), with optional tracking
create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_note text default null,
  p_courier text default null,
  p_tracking_number text default null,
  p_tracking_url text default null
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  if v_order.status <> p_status and not public.order_transition_allowed(v_order.status, p_status) then
    raise exception 'Cannot move an order from % to %', v_order.status, p_status using errcode = '22023';
  end if;

  update public.orders set
    status = p_status,
    courier = coalesce(nullif(trim(p_courier), ''), courier),
    tracking_number = coalesce(nullif(trim(p_tracking_number), ''), tracking_number),
    tracking_url = coalesce(nullif(trim(p_tracking_url), ''), tracking_url)
  where id = p_order_id
  returning * into v_order;

  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, p_status, nullif(trim(p_note), ''), auth.uid());

  return v_order;
end $$;

-- Admin flags or clears "needs attention" (e.g. after checking an oversold order)
create or replace function public.admin_set_attention(p_order_id uuid, p_value boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  update public.orders set needs_attention = p_value where id = p_order_id;
end $$;

-- Payment confirmed (from the checkout callback or the webhook).
-- Idempotent: a second call for the same payment does nothing.
create or replace function public.mark_order_paid(
  p_razorpay_order_id text,
  p_razorpay_payment_id text
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_item record;
  v_oversold boolean := false;
begin
  select * into v_order from public.orders where razorpay_order_id = p_razorpay_order_id for update;
  if not found then
    raise exception 'Order not found for %', p_razorpay_order_id using errcode = 'P0002';
  end if;

  if v_order.status not in ('pending_payment', 'payment_failed') then
    return v_order; -- already handled
  end if;

  for v_item in select product_id, quantity from public.order_items where order_id = v_order.id and product_id is not null loop
    update public.products set stock = stock - v_item.quantity where id = v_item.product_id;
    if (select stock from public.products where id = v_item.product_id) < 0 then
      v_oversold := true;
    end if;
  end loop;

  update public.orders set
    status = 'paid',
    razorpay_payment_id = p_razorpay_payment_id,
    paid_at = now(),
    invoice_number = 'INV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 6, '0'),
    needs_attention = needs_attention or v_oversold
  where id = v_order.id
  returning * into v_order;

  insert into public.order_events (order_id, status, note)
  values (v_order.id, 'paid', case when v_oversold then 'Paid. Stock went below zero for an item, check before packing.' else 'Payment received' end);

  return v_order;
end $$;

create or replace function public.mark_order_payment_failed(p_razorpay_order_id text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where razorpay_order_id = p_razorpay_order_id for update;
  if not found or v_order.status <> 'pending_payment' then
    return;
  end if;
  update public.orders set status = 'payment_failed' where id = v_order.id;
  insert into public.order_events (order_id, status, note)
  values (v_order.id, 'payment_failed', left(coalesce(p_reason, 'Payment failed'), 500));
end $$;

-- Customer cancels an order they haven't paid for
create or replace function public.cancel_unpaid_order(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id and user_id = auth.uid() for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if v_order.status not in ('pending_payment', 'payment_failed') then
    raise exception 'Only unpaid orders can be cancelled here' using errcode = '22023';
  end if;
  update public.orders set status = 'cancelled' where id = p_order_id;
  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, 'cancelled', 'Cancelled by customer', auth.uid());
end $$;

-- Public order tracking by order number + email (no login needed)
create or replace function public.track_order(p_order_number text, p_email text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders
    where order_number = upper(trim(p_order_number))
      and lower(customer_email) = lower(trim(p_email));
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'order_number', v_order.order_number,
    'status', v_order.status,
    'created_at', v_order.created_at,
    'courier', v_order.courier,
    'tracking_number', v_order.tracking_number,
    'tracking_url', v_order.tracking_url,
    'city', v_order.shipping_address ->> 'city',
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('status', e.status, 'note', e.note, 'created_at', e.created_at) order by e.created_at)
      from public.order_events e where e.order_id = v_order.id
    ), '[]'::jsonb)
  );
end $$;

-- Lock down the security-definer functions
revoke all on function public.mark_order_paid(text, text) from public, anon, authenticated;
revoke all on function public.mark_order_payment_failed(text, text) from public, anon, authenticated;
revoke all on function public.admin_update_order_status(uuid, public.order_status, text, text, text, text) from public, anon;
revoke all on function public.cancel_unpaid_order(uuid) from public, anon;
revoke all on function public.admin_set_attention(uuid, boolean) from public, anon;
grant execute on function public.admin_set_attention(uuid, boolean) to authenticated;
revoke all on function public.track_order(text, text) from public;
grant execute on function public.admin_update_order_status(uuid, public.order_status, text, text, text, text) to authenticated;
grant execute on function public.cancel_unpaid_order(uuid) to authenticated;
grant execute on function public.track_order(text, text) to anon, authenticated;
grant execute on function public.mark_order_paid(text, text) to service_role;
grant execute on function public.mark_order_payment_failed(text, text) to service_role;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.waitlist_entries enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.payment_events enable row level security;
alter table public.drop_subscribers enable row level security;

-- profiles
drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles: update own or admin" on public.profiles;
create policy "profiles: update own or admin" on public.profiles
  for update to authenticated using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- addresses
drop policy if exists "addresses: own" on public.addresses;
create policy "addresses: own" on public.addresses
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "addresses: admin read" on public.addresses;
create policy "addresses: admin read" on public.addresses
  for select to authenticated using (public.is_admin());

-- products: shoppers see live + coming-soon; admins see everything
drop policy if exists "products: public read" on public.products;
create policy "products: public read" on public.products
  for select to anon, authenticated using (status in ('live', 'waitlist'));
drop policy if exists "products: admin all" on public.products;
create policy "products: admin all" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "product_images: public read" on public.product_images;
create policy "product_images: public read" on public.product_images
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.status in ('live', 'waitlist')));
drop policy if exists "product_images: admin all" on public.product_images;
create policy "product_images: admin all" on public.product_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- waitlist: anyone can join a coming-soon product; people see their own
drop policy if exists "waitlist: join" on public.waitlist_entries;
create policy "waitlist: join" on public.waitlist_entries
  for insert to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and exists (select 1 from public.products p where p.id = product_id and p.status = 'waitlist')
  );
drop policy if exists "waitlist: read own" on public.waitlist_entries;
create policy "waitlist: read own" on public.waitlist_entries
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "waitlist: admin all" on public.waitlist_entries;
create policy "waitlist: admin all" on public.waitlist_entries
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- orders: created only by the server (service role); customers read their own
drop policy if exists "orders: read own" on public.orders;
create policy "orders: read own" on public.orders
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "orders: admin read" on public.orders;
create policy "orders: admin read" on public.orders
  for select to authenticated using (public.is_admin());

drop policy if exists "order_items: read own" on public.order_items;
create policy "order_items: read own" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

drop policy if exists "order_events: read own" on public.order_events;
create policy "order_events: read own" on public.order_events
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

drop policy if exists "drop_subscribers: sign up" on public.drop_subscribers;
create policy "drop_subscribers: sign up" on public.drop_subscribers
  for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());
drop policy if exists "drop_subscribers: admin read" on public.drop_subscribers;
create policy "drop_subscribers: admin read" on public.drop_subscribers
  for select to authenticated using (public.is_admin());

-- payment_events: service role only (no policies on purpose)

-- Table privileges (RLS still applies on top)
grant usage on schema public to anon, authenticated;
grant select on public.products, public.product_images to anon, authenticated;
grant insert on public.waitlist_entries to anon, authenticated;
grant insert on public.drop_subscribers to anon, authenticated;
grant select on public.drop_subscribers to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
grant insert, update, delete on public.products, public.product_images to authenticated;
grant select, update, delete on public.waitlist_entries to authenticated;
grant select on public.orders, public.order_items, public.order_events to authenticated;

-- The server (service role) creates orders and confirms payments. Supabase
-- usually grants this by default; being explicit keeps older projects working.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------
-- Storage: product photos (public to read, admins to write)
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product images: public read" on storage.objects;
create policy "product images: public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'product-images');
drop policy if exists "product images: admin insert" on storage.objects;
create policy "product images: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images: admin update" on storage.objects;
create policy "product images: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images: admin delete" on storage.objects;
create policy "product images: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
