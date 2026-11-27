-- =============================================================================
-- 0002 · Tablas, constraints e índices
-- =============================================================================
-- Convención:
--   * Nombres de tablas/columnas en inglés.
--   * Valores de enum del dominio en español.
--   * `latitude` / `longitude` son la interfaz de escritura; la columna
--     `location geography(Point,4326)` es la fuente de verdad geoespacial y se
--     mantiene sincronizada por trigger (0003).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Perfiles (extiende auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'cliente',
  full_name text not null check (length(trim(full_name)) > 0),
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Comercios
-- ---------------------------------------------------------------------------
create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  description text,
  logo_url text,
  phone text,
  address_line text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location extensions.geography(Point, 4326) not null,
  delivery_radius_meters integer not null default 5000
    check (delivery_radius_meters between 500 and 50000),
  is_active boolean not null default true,
  rating numeric(3, 2) not null default 5.00 check (rating between 0 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------------
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (merchant_id, name)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  category_id uuid references public.product_categories (id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  description text,
  price numeric(12, 2) not null check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Direcciones de clientes
-- ---------------------------------------------------------------------------
create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  label text not null default 'Casa',
  address_line text not null,
  reference text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location extensions.geography(Point, 4326) not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- Una sola dirección por defecto por cliente
create unique index customer_addresses_one_default_idx
  on public.customer_addresses (customer_id)
  where is_default;

-- ---------------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default (
    'PY-' || to_char(now(), 'YYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
  ),
  customer_id uuid not null references public.profiles (id) on delete restrict,
  merchant_id uuid not null references public.merchants (id) on delete restrict,
  driver_id uuid references public.profiles (id) on delete set null,
  status public.order_status not null default 'pendiente',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'pendiente',
  payment_proof_url text,
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  delivery_fee numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  cash_received numeric(12, 2) check (cash_received is null or cash_received >= 0),
  change_amount numeric(12, 2) check (change_amount is null or change_amount >= 0),
  delivery_address_line text not null,
  delivery_reference text,
  delivery_latitude double precision not null check (delivery_latitude between -90 and 90),
  delivery_longitude double precision not null check (delivery_longitude between -180 and 180),
  delivery_location extensions.geography(Point, 4326) not null,
  notes text,
  cancellation_reason text,
  accepted_at timestamptz,
  ready_at timestamptz,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- El total siempre es subtotal + envío (lo recalcula un trigger)
  constraint orders_total_matches check (total = subtotal + delivery_fee),
  -- En efectivo el cliente debe indicar con cuánto billete paga
  constraint orders_cash_requires_amount check (
    payment_method <> 'efectivo' or cash_received is not null
  ),
  -- Cancelar exige motivo
  constraint orders_cancellation_reason check (
    status <> 'cancelado'
    or (cancellation_reason is not null and length(trim(cancellation_reason)) > 0)
  ),
  -- Un pedido en camino necesita repartidor asignado
  constraint orders_driver_required check (
    status <> 'en_camino' or driver_id is not null
  )
);

-- ---------------------------------------------------------------------------
-- Detalle del pedido (snapshot del producto al momento de comprar)
-- ---------------------------------------------------------------------------
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0 and quantity <= 100),
  line_total numeric(12, 2) generated always as (unit_price * quantity) stored,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Historial de estados (auditoría + realtime)
-- ---------------------------------------------------------------------------
create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  changed_by uuid references public.profiles (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Repartidores
-- ---------------------------------------------------------------------------
create table public.driver_profiles (
  id uuid primary key references public.profiles (id) on delete cascade,
  vehicle_type text not null default 'moto'
    check (vehicle_type in ('moto', 'bicicleta', 'auto', 'a_pie')),
  is_available boolean not null default false,
  is_verified boolean not null default false,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  location extensions.geography(Point, 4326),
  last_location_at timestamptz,
  rating numeric(3, 2) not null default 5.00 check (rating between 0 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Histórico de posiciones para seguimiento en vivo
create table public.driver_locations (
  id bigint generated always as identity primary key,
  driver_id uuid not null references public.driver_profiles (id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location extensions.geography(Point, 4326) not null,
  recorded_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Zonas de entrega (polígonos PostGIS con tarifa)
-- ---------------------------------------------------------------------------
create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  name text not null,
  area extensions.geography(Polygon, 4326) not null,
  delivery_fee numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  min_order_total numeric(12, 2) not null default 0 check (min_order_total >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Índices
-- ---------------------------------------------------------------------------
create index merchants_location_gix on public.merchants using gist (location);
create index merchants_owner_idx on public.merchants (owner_id);

create index products_merchant_idx on public.products (merchant_id);
create index product_categories_merchant_idx on public.product_categories (merchant_id);

create index customer_addresses_customer_idx on public.customer_addresses (customer_id);
create index customer_addresses_location_gix on public.customer_addresses using gist (location);

create index orders_location_gix on public.orders using gist (delivery_location);
create index orders_customer_created_idx on public.orders (customer_id, created_at desc);
create index orders_merchant_created_idx on public.orders (merchant_id, created_at desc);
create index orders_driver_idx on public.orders (driver_id) where driver_id is not null;
create index orders_status_created_idx on public.orders (status, created_at desc);
-- Búsqueda rápida de pedidos ofrecidos a repartidores
create index orders_ready_unassigned_idx
  on public.orders (created_at desc)
  where status = 'listo_para_recoger' and driver_id is null;

create index order_items_order_idx on public.order_items (order_id);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at desc);

create index driver_profiles_location_gix on public.driver_profiles using gist (location);
create index driver_profiles_available_idx on public.driver_profiles (is_available) where is_available;
create index driver_locations_driver_time_idx on public.driver_locations (driver_id, recorded_at desc);
create index driver_locations_gix on public.driver_locations using gist (location);

create index delivery_zones_merchant_idx on public.delivery_zones (merchant_id);
create index delivery_zones_area_gix on public.delivery_zones using gist (area);
