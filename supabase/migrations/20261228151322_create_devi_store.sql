create schema if not exists devi_store;

create table if not exists devi_store.products (
  id text primary key check (id ~ '^[A-Za-z0-9_-]+$'),
  name text not null,
  metal text not null check (metal in ('Gold', 'Silver')),
  audience text not null check (audience in ('Women', 'Men', 'Kids')),
  style text not null check (style in ('Earrings', 'Payal', 'Ring', 'Toe ring', 'Necklaces')),
  price_paise bigint not null check (price_paise > 0),
  stock integer not null default 0 check (stock >= 0),
  description text not null default '',
  image_path text,
  image_url text,
  new_arrival boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists devi_store.orders (
  id uuid primary key,
  created_at timestamptz not null default now(),
  customer_name text not null,
  email text not null,
  mobile text not null,
  street text not null,
  city text not null,
  pin_code text not null,
  country text not null,
  total_paise bigint not null check (total_paise > 0),
  status text not null default 'awaiting_whatsapp'
    check (status in ('awaiting_whatsapp', 'new', 'processing', 'shipped', 'delivered', 'cancelled'))
);

create table if not exists devi_store.order_items (
  order_id uuid not null references devi_store.orders(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  metal text not null,
  style text not null,
  quantity integer not null check (quantity between 1 and 10),
  unit_price_paise bigint not null check (unit_price_paise > 0),
  primary key (order_id, product_id)
);

create index if not exists orders_created_at_idx on devi_store.orders(created_at desc);
