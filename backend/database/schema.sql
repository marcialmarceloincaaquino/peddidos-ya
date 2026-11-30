-- =============================================================================
-- Pedidos Ya · Esquema PostgreSQL + PostGIS (Fase 1)
-- =============================================================================
-- Esquema de referencia independiente del backend Supabase existente.
-- Convenciones:
--   * Tablas/columnas en inglés; valores de enum del dominio en español.
--   * `geography(Point,4326)` es la fuente de verdad geoespacial.
--   * Ejecutar con: psql "$DATABASE_URL" -f backend/database/schema.sql
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensiones
-- ---------------------------------------------------------------------------
create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tipos de dominio
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type user_role as enum ('admin', 'comercio', 'repartidor', 'cliente');
  end if;

  if not exists (select 1 from pg_type where typname = 'order_status') then
    create type order_status as enum (
      'pendiente',
      'aceptado',
      'listo_para_recoger',
      'en_camino',
      'entregado',
      'cancelado'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'payment_method') then
    create type payment_method as enum ('efectivo', 'qr');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Usuarios
-- ---------------------------------------------------------------------------
create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null check (length(trim(full_name)) > 0),
  phone         text,
  email         text not null unique check (position('@' in email) > 1),
  password_hash text not null,
  role          user_role not null default 'cliente',
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Comercios
-- ---------------------------------------------------------------------------
create table if not exists stores (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references users (id) on delete restrict,
  name         text not null check (length(trim(name)) > 0),
  description  text,
  category     text,
  address      text not null,
  location     geography(Point, 4326) not null,
  is_open      boolean not null default true,
  delivery_fee numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  qr_image_url text,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Catálogo de productos
-- ---------------------------------------------------------------------------
create table if not exists products (
  id           uuid primary key default gen_random_uuid(),
  store_id     uuid not null references stores (id) on delete cascade,
  name         text not null check (length(trim(name)) > 0),
  description  text,
  price        numeric(12, 2) not null check (price >= 0),
  image_url    text,
  is_available boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Perfil de repartidor (1:1 con users)
-- ---------------------------------------------------------------------------
create table if not exists driver_profiles (
  user_id          uuid primary key references users (id) on delete cascade,
  vehicle_type     text not null default 'moto'
    check (vehicle_type in ('moto', 'bicicleta', 'auto', 'a_pie')),
  license_plate    text,
  is_online        boolean not null default false,
  current_location geography(Point, 4326),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------------
create table if not exists orders (
  id                uuid primary key default gen_random_uuid(),
  customer_id       uuid not null references users (id) on delete restrict,
  store_id          uuid not null references stores (id) on delete restrict,
  driver_id         uuid references users (id) on delete set null,
  status            order_status not null default 'pendiente',
  payment_method    payment_method not null,
  cash_tendered     numeric(12, 2) check (cash_tendered is null or cash_tendered >= 0),
  qr_receipt_url    text,
  delivery_address  text not null check (length(trim(delivery_address)) > 0),
  delivery_zone     text,
  delivery_reference text,
  delivery_location geography(Point, 4326) not null,
  subtotal          numeric(12, 2) not null default 0 check (subtotal >= 0),
  delivery_fee      numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  total             numeric(12, 2) not null default 0 check (total >= 0),
  cancellation_reason text,
  created_at        timestamptz not null default now(),

  constraint orders_total_matches
    check (total = subtotal + delivery_fee),

  -- Contra entrega: el cliente debe indicar con cuánto billete paga.
  constraint orders_cash_requires_amount
    check (payment_method <> 'efectivo' or cash_tendered is not null),

  -- Cancelar siempre exige motivo.
  constraint orders_cancellation_reason
    check (
      status <> 'cancelado'
      or (cancellation_reason is not null and length(trim(cancellation_reason)) > 0)
    ),

  -- Un pedido en camino necesita repartidor asignado.
  constraint orders_driver_required
    check (status <> 'en_camino' or driver_id is not null)
);

-- ---------------------------------------------------------------------------
-- Detalle del pedido
-- ---------------------------------------------------------------------------
create table if not exists order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders (id) on delete cascade,
  product_id uuid references products (id) on delete set null,
  quantity   integer not null check (quantity > 0 and quantity <= 100),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  notes      text
);

-- ---------------------------------------------------------------------------
-- Trigger: mantener driver_profiles.updated_at al día
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists driver_profiles_set_updated_at on driver_profiles;
create trigger driver_profiles_set_updated_at
  before update on driver_profiles
  for each row
  execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Índices espaciales (GIST)
-- ---------------------------------------------------------------------------
create index if not exists stores_location_gix
  on stores using gist (location);

create index if not exists driver_profiles_location_gix
  on driver_profiles using gist (current_location);

create index if not exists orders_delivery_location_gix
  on orders using gist (delivery_location);

-- ---------------------------------------------------------------------------
-- Índices de apoyo
-- ---------------------------------------------------------------------------
create index if not exists stores_owner_idx on stores (owner_id);

create index if not exists products_store_idx on products (store_id);
create index if not exists products_available_idx on products (store_id) where is_available;

create index if not exists driver_profiles_online_idx on driver_profiles (is_online) where is_online;

create index if not exists orders_customer_created_idx on orders (customer_id, created_at desc);
create index if not exists orders_store_created_idx on orders (store_id, created_at desc);
create index if not exists orders_driver_idx on orders (driver_id) where driver_id is not null;
create index if not exists orders_status_created_idx on orders (status, created_at desc);

create index if not exists order_items_order_idx on order_items (order_id);
create index if not exists order_items_product_idx on order_items (product_id);
