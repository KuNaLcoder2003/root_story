-- Database security and business-rule tests.
-- Run with scripts/test-db.sh (needs a local Postgres 15+ install).
-- Every check raises an error if it fails, so the script stops at the first failure.

\set ON_ERROR_STOP on
\set QUIET on

-- ---------- Fixtures (as the database owner) ----------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'asha@example.com', '{"full_name":"Asha"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bina@example.com', '{"full_name":"Bina"}'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.com', '{}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';

insert into public.products (id, slug, name, category, status, price_paise, stock)
values ('10000000-0000-0000-0000-000000000001', 'secret-draft', 'Secret Draft', 'chips', 'draft', 30000, 5),
       ('10000000-0000-0000-0000-000000000002', 'next-flavour', 'Next Flavour', 'puffs', 'waitlist', 9900, 0);

do $$ begin
  assert (select count(*) from public.profiles) = 3, 'signup trigger should create a profile per user';
  assert (select full_name from public.profiles where email = 'asha@example.com') = 'Asha', 'full_name copied from signup metadata';
  raise notice 'ok  profiles are created on signup';
end $$;

-- ---------- Anonymous shopper ----------
set role anon;
do $$ begin
  assert (select count(*) from public.products where slug = 'secret-draft') = 0, 'anon must not see drafts';
  assert (select count(*) from public.products where status = 'live') > 0, 'anon sees live products';
  assert (select count(*) from public.products where status = 'waitlist') > 0, 'anon sees coming-soon products';
  assert (select count(*) from public.product_images) > 0, 'anon sees images of visible products';
  raise notice 'ok  anon sees live and coming-soon products only';
end $$;

do $$ begin
  insert into public.waitlist_entries (product_id, email)
  select id, 'fan@example.com' from public.products where slug = 'next-flavour';
  raise notice 'ok  anon can join a waitlist';
end $$;

do $$ begin
  begin
    insert into public.waitlist_entries (product_id, email)
    select id, 'fan@example.com' from public.products where slug = 'edamame-beans-masala';
    raise exception 'FAIL: joined the waitlist of a live product';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.waitlist_entries (product_id, email)
    select id, 'fan@example.com' from public.products where slug = 'next-flavour';
    raise exception 'FAIL: duplicate waitlist signup accepted';
  exception when unique_violation then null;
  end;
  raise notice 'ok  waitlist rejects live products and duplicates';
end $$;

do $$ begin
  insert into public.drop_subscribers (contact) values ('9876543210');
  begin
    perform 1 from public.drop_subscribers;
    raise exception 'FAIL: anon read the subscriber list';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  anon can sign up for drops but not read the list';
end $$;

do $$ begin
  begin
    perform 1 from public.orders;
    raise exception 'FAIL: anon could read orders';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  anon cannot read orders';
end $$;
reset role;

-- ---------- Customer Asha ----------
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false) \g /dev/null

do $$ begin
  update public.profiles set full_name = 'Asha Sharma', phone = '9876543210' where id = auth.uid();
  assert (select full_name from public.profiles where id = auth.uid()) = 'Asha Sharma';
  assert (select count(*) from public.profiles) = 1, 'customer sees only their own profile';
  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    raise exception 'FAIL: customer promoted themselves';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  customers edit their profile but cannot become admin';
end $$;

do $$ begin
  insert into public.addresses (user_id, label, full_name, phone, line1, city, state, pincode, is_default)
  values (auth.uid(), 'Home', 'Asha Sharma', '9876543210', '12 Johari Bazaar', 'Jaipur', 'Rajasthan', '302003', true);
  insert into public.addresses (user_id, label, full_name, phone, line1, city, state, pincode, is_default)
  values (auth.uid(), 'Work', 'Asha Sharma', '9876543210', '5 MI Road', 'Jaipur', 'Rajasthan', '302001', true);
  assert (select count(*) from public.addresses where is_default) = 1, 'only one default address';
  assert (select label from public.addresses where is_default) = 'Work', 'newest default wins';
  begin
    insert into public.addresses (user_id, full_name, phone, line1, city, state, pincode)
    values ('00000000-0000-0000-0000-00000000000b', 'Bina', '9876543210', 'Somewhere', 'Jaipur', 'Rajasthan', '302001');
    raise exception 'FAIL: wrote an address for another user';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.addresses (user_id, full_name, phone, line1, city, state, pincode)
    values (auth.uid(), 'Asha', '12345', 'Somewhere', 'Jaipur', 'Rajasthan', '302001');
    raise exception 'FAIL: invalid phone accepted';
  exception when check_violation then null;
  end;
  raise notice 'ok  addresses are private, validated, with one default';
end $$;

do $$ begin
  begin
    insert into public.orders (customer_email, subtotal_paise, total_paise, shipping_address)
    values ('asha@example.com', 100, 100, '{}');
    raise exception 'FAIL: customer created an order directly';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.mark_order_paid('rzp_x', 'pay_x');
    raise exception 'FAIL: customer could mark an order paid';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  customers cannot create or pay orders directly';
end $$;
reset role;

-- ---------- Server creates an order for Asha (service role) ----------
set role service_role;
do $$
declare v_order uuid; v_pid uuid;
begin
  select id into v_pid from public.products where slug = 'edamame-beans-masala';
  insert into public.orders (id, user_id, customer_email, subtotal_paise, shipping_paise, total_paise, shipping_address, razorpay_order_id)
  values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'asha@example.com', 29800, 0, 29800,
          '{"full_name":"Asha Sharma","city":"Jaipur","state":"Rajasthan","pincode":"302003"}', 'order_TEST1')
  returning id into v_order;
  insert into public.order_items (order_id, product_id, product_name, product_slug, unit_price_paise, quantity, line_total_paise)
  values (v_order, v_pid, 'Edamame Beans', 'edamame-beans-masala', 14900, 2, 29800);
  insert into public.order_events (order_id, status, note) values (v_order, 'pending_payment', 'Order placed');

  insert into public.orders (id, user_id, customer_email, subtotal_paise, shipping_paise, total_paise, shipping_address, razorpay_order_id)
  values ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', 'asha@example.com', 4900, 4900, 9800,
          '{"city":"Jaipur"}', 'order_TEST2');

  begin
    insert into public.orders (user_id, customer_email, subtotal_paise, shipping_paise, total_paise, shipping_address)
    values ('00000000-0000-0000-0000-00000000000a', 'asha@example.com', 100, 0, 999, '{}');
    raise exception 'FAIL: inconsistent total accepted';
  exception when check_violation then null;
  end;
  raise notice 'ok  server creates orders; totals must add up';
end $$;

do $$
declare v_stock_before int; v_stock_after int; v_inv text; v_order public.orders;
begin
  select stock into v_stock_before from public.products where slug = 'edamame-beans-masala';
  v_order := public.mark_order_paid('order_TEST1', 'pay_TEST1');
  assert v_order.status = 'paid', 'order marked paid';
  assert v_order.invoice_number like 'INV-%', 'invoice number assigned';
  v_inv := v_order.invoice_number;
  select stock into v_stock_after from public.products where slug = 'edamame-beans-masala';
  assert v_stock_after = v_stock_before - 2, 'stock decremented once';

  v_order := public.mark_order_paid('order_TEST1', 'pay_TEST1'); -- webhook retry
  assert v_order.invoice_number = v_inv, 'second call keeps the same invoice';
  assert (select stock from public.products where slug = 'edamame-beans-masala') = v_stock_after, 'second call does not touch stock';
  assert (select count(*) from public.order_events where order_id = v_order.id and status = 'paid') = 1, 'one paid event';

  perform public.mark_order_payment_failed('order_TEST1', 'late failure');
  assert (select status from public.orders where razorpay_order_id = 'order_TEST1') = 'paid', 'failure after success is ignored';
  raise notice 'ok  marking paid is idempotent, assigns invoice, moves stock once';
end $$;
reset role;

-- ---------- Bina can't see Asha's orders ----------
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$ begin
  assert (select count(*) from public.orders) = 0, 'other customers see no orders';
  assert (select count(*) from public.order_items) = 0, 'other customers see no order items';
  assert (select count(*) from public.addresses) = 0, 'other customers see no addresses';
  begin
    perform public.cancel_unpaid_order('20000000-0000-0000-0000-000000000002');
    raise exception 'FAIL: cancelled someone else''s order';
  exception when no_data_found then null;
  end;
  raise notice 'ok  customers cannot see or cancel each other''s orders';
end $$;

-- ---------- Asha's view ----------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false) \g /dev/null
do $$ begin
  assert (select count(*) from public.orders) = 2, 'customer sees own orders';
  assert (select count(*) from public.order_items) = 1;
  assert (select count(*) from public.order_events) >= 2, 'customer sees own timeline';
  perform public.cancel_unpaid_order('20000000-0000-0000-0000-000000000002');
  assert (select status from public.orders where id = '20000000-0000-0000-0000-000000000002') = 'cancelled';
  begin
    perform public.cancel_unpaid_order('20000000-0000-0000-0000-000000000001');
    raise exception 'FAIL: cancelled a paid order';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.admin_update_order_status('20000000-0000-0000-0000-000000000001', 'shipped');
    raise exception 'FAIL: customer used the admin status function';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_set_attention('20000000-0000-0000-0000-000000000001', true);
    raise exception 'FAIL: customer flagged an order';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  customers cancel unpaid orders only, cannot run admin actions';
end $$;
reset role;

-- ---------- Admin ----------
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false) \g /dev/null
do $$
declare v_order public.orders;
begin
  assert (select count(*) from public.products where slug = 'secret-draft') = 1, 'admin sees drafts';
  assert (select count(*) from public.orders) = 2, 'admin sees all orders';
  assert (select count(*) from public.waitlist_entries) = 1, 'admin sees waitlist signups';
  assert (select count(*) from public.drop_subscribers) = 1, 'admin sees drop subscribers';

  v_order := public.admin_update_order_status('20000000-0000-0000-0000-000000000001', 'packed', 'Packed with care');
  assert v_order.status = 'packed';
  v_order := public.admin_update_order_status('20000000-0000-0000-0000-000000000001', 'shipped', null, 'Delhivery', 'DLV123', null);
  assert v_order.tracking_number = 'DLV123' and v_order.courier = 'Delhivery';
  begin
    perform public.admin_update_order_status('20000000-0000-0000-0000-000000000001', 'pending_payment');
    raise exception 'FAIL: illegal status move accepted';
  exception when invalid_parameter_value then null;
  end;

  perform public.admin_set_attention('20000000-0000-0000-0000-000000000001', true);
  assert (select needs_attention from public.orders where id = '20000000-0000-0000-0000-000000000001');
  perform public.admin_set_attention('20000000-0000-0000-0000-000000000001', false);

  insert into public.products (slug, name, category, status, price_paise) values ('admin-made', 'Admin Made', 'chips', 'waitlist', 4900);
  update public.products set status = 'live' where slug = 'admin-made';
  update public.profiles set role = 'admin' where email = 'bina@example.com';
  update public.profiles set role = 'customer' where email = 'bina@example.com';
  insert into storage.objects (bucket_id, name) values ('product-images', 'x/photo.webp');
  raise notice 'ok  admins manage products, orders, roles and photos';
end $$;
reset role;

-- ---------- Storage: customers can't upload product photos ----------
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false) \g /dev/null
do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('product-images', 'x/hack.webp');
    raise exception 'FAIL: customer uploaded a product photo';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  only admins upload product photos';
end $$;
reset role;

-- ---------- Public tracking (anon, by order number + email) ----------
do $$
declare v_num text; v jsonb;
begin
  select order_number into v_num from public.orders where id = '20000000-0000-0000-0000-000000000001';
  execute 'set role anon';
  v := public.track_order(lower(v_num), ' ASHA@example.com ');
  assert v is not null and v ->> 'status' = 'shipped', 'tracking by number + email works';
  assert jsonb_array_length(v -> 'events') >= 3, 'tracking shows the timeline';
  assert public.track_order(v_num, 'someone@else.com') is null, 'wrong email reveals nothing';
  execute 'reset role';
  raise notice 'ok  public tracking needs the matching email';
end $$;

\echo
\echo 'All database tests passed.'
