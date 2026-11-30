-- =============================================================================
-- Pedidos Ya · Datos de prueba de Llallagua (Fase 3)
-- =============================================================================
-- Requiere haber ejecutado schema.sql y migrations/0001_llallagua.sql.
-- Ejecutar con: psql "$DATABASE_URL" -f backend/database/seed.sql
--
-- Usuarios demo (solo entorno local):
--   cliente@demo.local     / demo1234
--   comercio@demo.local    / demo1234
--   repartidor@demo.local  / demo1234
--
-- Ciudad: Llallagua, Provincia Bustillo, Departamento de Potosí, Bolivia.
-- Centro de referencia: -18.4233, -66.5856
-- Precios en Bolivianos (Bs.).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Usuarios
-- ---------------------------------------------------------------------------
insert into users (id, full_name, phone, email, password_hash, role)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'Ana Quispe',
    '+59170000001',
    'cliente@demo.local',
    crypt('demo1234', gen_salt('bf')),
    'cliente'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Carlos Mamani',
    '+59170000002',
    'comercio@demo.local',
    crypt('demo1234', gen_salt('bf')),
    'comercio'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'Diego Choque',
    '+59170000003',
    'repartidor@demo.local',
    crypt('demo1234', gen_salt('bf')),
    'repartidor'
  )
on conflict (id) do update set
  full_name = excluded.full_name,
  phone = excluded.phone,
  email = excluded.email,
  password_hash = excluded.password_hash,
  role = excluded.role;

-- ---------------------------------------------------------------------------
-- Comercios de Llallagua
-- ---------------------------------------------------------------------------
insert into stores (id, owner_id, name, description, category, address, location, is_open, delivery_fee, qr_image_url)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '22222222-2222-4222-8222-222222222222',
    'Sabor Llallagua',
    'Comida típica potosina preparada al momento, a pasos de la Plaza del Minero.',
    'Restaurante',
    'Av. 10 de Noviembre #123, Plaza del Minero, Llallagua',
    st_setsrid(st_makepoint(-66.5878, -18.4227), 4326)::geography,
    true,
    5.00,
    'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=QR-Simple-Bolivia-Sabor-Llallagua'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab',
    '22222222-2222-4222-8222-222222222222',
    'Salteñería El Minero',
    'Salteñas, empanadas y api caliente para el frío de Llallagua.',
    'Panadería',
    'Calle Sucre #45, frente a la Plaza del Minero, Llallagua',
    st_setsrid(st_makepoint(-66.5872, -18.4231), 4326)::geography,
    true,
    5.00,
    'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=Tigo-Money-Saltenria-El-Minero'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaac',
    '22222222-2222-4222-8222-222222222222',
    'Pollos Siglo XX',
    'Pollo a la broaster con papas y ensalada, en pleno barrio Siglo XX.',
    'Pollería',
    'Av. Principal Siglo XX #210, Llallagua',
    st_setsrid(st_makepoint(-66.5830, -18.4120), 4326)::geography,
    true,
    8.00,
    'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=Yape-Pollos-Siglo-XX'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaad',
    '22222222-2222-4222-8222-222222222222',
    'Tienda Doña Rosa',
    'Abarrotes, bebidas y snacks para llevar, en la zona de Catavi.',
    'Tienda',
    'Calle Bolívar s/n, Catavi, Llallagua',
    st_setsrid(st_makepoint(-66.5930, -18.4345), 4326)::geography,
    true,
    8.00,
    null
  )
on conflict (id) do update set
  owner_id = excluded.owner_id,
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  address = excluded.address,
  location = excluded.location,
  is_open = excluded.is_open,
  delivery_fee = excluded.delivery_fee,
  qr_image_url = excluded.qr_image_url;

-- ---------------------------------------------------------------------------
-- Perfil de repartidor (centro de Llallagua)
-- ---------------------------------------------------------------------------
insert into driver_profiles (user_id, vehicle_type, license_plate, is_online, current_location)
values (
  '33333333-3333-4333-8333-333333333333',
  'moto',
  'LLG-1234',
  true,
  st_setsrid(st_makepoint(-66.5856, -18.4233), 4326)::geography
)
on conflict (user_id) do update set
  vehicle_type = excluded.vehicle_type,
  license_plate = excluded.license_plate,
  is_online = excluded.is_online,
  current_location = excluded.current_location;

-- ---------------------------------------------------------------------------
-- Productos (precios en Bolivianos)
-- ---------------------------------------------------------------------------
insert into products (id, store_id, name, description, price, image_url, is_available)
values
  -- Sabor Llallagua
  (
    'b1111111-1111-4111-8111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Silpancho',
    'Carne apanada, arroz, papa y huevo.',
    25.00,
    'https://images.unsplash.com/photo-1544025162-d76694265947',
    true
  ),
  (
    'b1111111-1111-4111-8111-111111111112',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Pique macho',
    'Carne, papas fritas, cebolla y locoto.',
    35.00,
    'https://images.unsplash.com/photo-1600891964092-4316c288032e',
    true
  ),
  (
    'b1111111-1111-4111-8111-111111111113',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Choripán',
    'Chorizo a la parrilla con pan y salsa.',
    15.00,
    'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba',
    true
  ),
  (
    'b1111111-1111-4111-8111-111111111114',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Refresco de mocochinchi',
    'Bebida tradicional fría de durazno deshidratado.',
    7.00,
    'https://images.unsplash.com/photo-1544145945-f90425340c7e',
    true
  ),
  -- Salteñería El Minero
  (
    'b2222222-2222-4222-8222-222222222221',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab',
    'Salteña de pollo',
    'Salteña jugosa recién horneada.',
    8.00,
    'https://images.unsplash.com/photo-1601050690597-df0568f70950',
    true
  ),
  (
    'b2222222-2222-4222-8222-222222222222',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab',
    'Salteña de carne',
    'Relleno de carne, papa y huevo.',
    8.00,
    'https://images.unsplash.com/photo-1601050690597-df0568f70950',
    true
  ),
  (
    'b2222222-2222-4222-8222-222222222223',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab',
    'Api con pastel',
    'Api caliente de maíz morado con pastel frito.',
    15.00,
    'https://images.unsplash.com/photo-1547592180-85f173990554',
    true
  ),
  -- Pollos Siglo XX
  (
    'b3333333-3333-4333-8333-333333333331',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaac',
    'Cuarto de pollo broaster',
    'Pollo broaster con papas fritas y ensalada.',
    25.00,
    'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58',
    true
  ),
  (
    'b3333333-3333-4333-8333-333333333332',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaac',
    'Alitas BBQ (6 unidades)',
    'Alitas bañadas en salsa BBQ.',
    20.00,
    'https://images.unsplash.com/photo-1567620832903-9fc6debc209f',
    true
  ),
  (
    'b3333333-3333-4333-8333-333333333333',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaac',
    'Gaseosa 2 litros',
    'Bebida fría para acompañar el pollo.',
    12.00,
    'https://images.unsplash.com/photo-1581636625402-29b2a704ef13',
    true
  ),
  -- Tienda Doña Rosa
  (
    'b4444444-4444-4444-8444-444444444441',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaad',
    'Pan de batalla',
    'Pan fresco del día, ideal para el desayuno.',
    3.00,
    'https://images.unsplash.com/photo-1509440159596-0249088772ff',
    true
  ),
  (
    'b4444444-4444-4444-8444-444444444442',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaad',
    'Leche Pil 1 litro',
    'Leche entera en caja.',
    8.00,
    'https://images.unsplash.com/photo-1550583724-b2692b85b150',
    true
  ),
  (
    'b4444444-4444-4444-8444-444444444443',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaad',
    'Agua mineral 2 litros',
    'Botella de agua sin gas.',
    5.00,
    'https://images.unsplash.com/photo-1523362628745-0c100150b504',
    true
  )
on conflict (id) do update set
  store_id = excluded.store_id,
  name = excluded.name,
  description = excluded.description,
  price = excluded.price,
  image_url = excluded.image_url,
  is_available = excluded.is_available;
