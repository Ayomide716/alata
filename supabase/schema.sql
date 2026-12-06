-- Alata Milk & Honey — Supabase schema
-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query),
-- then run supabase/seed.sql to load the sample menu.

-- ─── Tables ──────────────────────────────────────────────────────────────

create table if not exists public.categories (
  id          text primary key,
  name        text not null,
  description text,
  sort        int  not null default 0
);

create table if not exists public.menu_items (
  id          text primary key,
  category_id text not null references public.categories(id) on update cascade,
  name        text not null,
  description text not null default '',
  price       int  not null check (price >= 0),
  image_url   text,
  available   boolean not null default true,
  featured    boolean not null default false,
  sort        int  not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique,
  customer_name    text not null,
  customer_phone   text not null,
  order_type       text not null check (order_type in ('dine_in', 'pickup', 'delivery')),
  table_number     text,
  delivery_address text,
  notes            text,
  payment_method   text not null check (payment_method in ('transfer', 'cash')),
  payment_status   text not null default 'unpaid' check (payment_status in ('unpaid', 'paid')),
  items            jsonb not null,
  subtotal         int not null,
  delivery_fee     int not null default 0,
  total            int not null,
  status           text not null default 'pending'
                   check (status in ('pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

drop trigger if exists menu_items_touch on public.menu_items;
create trigger menu_items_touch before update on public.menu_items
  for each row execute function public.touch_updated_at();

-- ─── Row level security ─────────────────────────────────────────────────
-- Anyone can read the menu. Only signed-in staff can change it.
-- Customers never touch the orders table directly: they use the
-- place_order and get_order functions below.

alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders     enable row level security;

drop policy if exists "menu is public" on public.categories;
create policy "menu is public" on public.categories for select using (true);
drop policy if exists "staff manage categories" on public.categories;
create policy "staff manage categories" on public.categories for all to authenticated using (true) with check (true);

drop policy if exists "menu items are public" on public.menu_items;
create policy "menu items are public" on public.menu_items for select using (true);
drop policy if exists "staff manage menu items" on public.menu_items;
create policy "staff manage menu items" on public.menu_items for all to authenticated using (true) with check (true);

drop policy if exists "staff read orders" on public.orders;
create policy "staff read orders" on public.orders for select to authenticated using (true);
drop policy if exists "staff update orders" on public.orders;
create policy "staff update orders" on public.orders for update to authenticated using (true) with check (true);

-- ─── Customer functions ─────────────────────────────────────────────────

-- Places an order. Prices always come from menu_items, never from the browser.
create or replace function public.place_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_items    jsonb := '[]'::jsonb;
  v_subtotal int := 0;
  v_fee      int := 0;
  v_code     text;
  v_type     text := payload->>'order_type';
  v_line     jsonb;
  v_item     menu_items%rowtype;
  v_qty      int;
  v_order    orders%rowtype;
  v_alphabet text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_delivery_fee constant int := 1500; -- keep in step with src/config/restaurant.ts
begin
  if coalesce(length(trim(payload->>'customer_name')), 0) < 2 then
    raise exception 'Enter your name.';
  end if;
  if coalesce(length(regexp_replace(payload->>'customer_phone', '\D', '', 'g')), 0) < 10 then
    raise exception 'Enter a valid phone number.';
  end if;
  if v_type not in ('dine_in', 'pickup', 'delivery') then
    raise exception 'Choose dine-in, pickup or delivery.';
  end if;
  if jsonb_array_length(coalesce(payload->'items', '[]'::jsonb)) = 0 then
    raise exception 'Your cart is empty.';
  end if;
  if jsonb_array_length(payload->'items') > 40 then
    raise exception 'That order is too large to place online. Please call us.';
  end if;

  for v_line in select * from jsonb_array_elements(payload->'items') loop
    select * into v_item from menu_items where id = v_line->>'item_id';
    if not found then
      raise exception 'One of the meals in your cart is no longer on the menu.';
    end if;
    if not v_item.available then
      raise exception '% has just sold out. Remove it to continue.', v_item.name;
    end if;
    v_qty := greatest(1, least(50, coalesce((v_line->>'quantity')::int, 1)));
    v_subtotal := v_subtotal + v_item.price * v_qty;
    v_items := v_items || jsonb_build_object(
      'item_id', v_item.id, 'name', v_item.name, 'unit_price', v_item.price, 'quantity', v_qty);
  end loop;

  if v_type = 'delivery' then
    v_fee := v_delivery_fee;
  end if;

  loop
    v_code := 'AMH-' || (
      select string_agg(substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1), '')
      from generate_series(1, 4));
    exit when not exists (select 1 from orders where code = v_code);
  end loop;

  insert into orders (code, customer_name, customer_phone, order_type, table_number, delivery_address,
                      notes, payment_method, items, subtotal, delivery_fee, total)
  values (
    v_code,
    left(trim(payload->>'customer_name'), 80),
    left(trim(payload->>'customer_phone'), 20),
    v_type,
    case when v_type = 'dine_in' then nullif(left(trim(payload->>'table_number'), 10), '') end,
    case when v_type = 'delivery' then nullif(left(trim(payload->>'delivery_address'), 300), '') end,
    nullif(left(trim(payload->>'notes'), 200), ''),
    case when payload->>'payment_method' = 'cash' then 'cash' else 'transfer' end,
    v_items, v_subtotal, v_fee, v_subtotal + v_fee
  )
  returning * into v_order;

  return to_jsonb(v_order);
end $$;

-- Looks up one order by its code, for the customer's tracking page.
create or replace function public.get_order(p_code text) returns jsonb
language sql security definer set search_path = public stable as $$
  select to_jsonb(o) from orders o where o.code = upper(trim(p_code));
$$;

revoke all on function public.place_order(jsonb) from public;
revoke all on function public.get_order(text) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.get_order(text) to anon, authenticated;

-- ─── Realtime ───────────────────────────────────────────────────────────
-- The staff dashboard listens for new and updated orders and menu changes.

do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.menu_items;
exception when duplicate_object then null;
end $$;

-- ─── Storage for menu photos ────────────────────────────────────────────

insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

drop policy if exists "menu images are public" on storage.objects;
create policy "menu images are public" on storage.objects
  for select using (bucket_id = 'menu-images');

drop policy if exists "staff upload menu images" on storage.objects;
create policy "staff upload menu images" on storage.objects
  for insert to authenticated with check (bucket_id = 'menu-images');
