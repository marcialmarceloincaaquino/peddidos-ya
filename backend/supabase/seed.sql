-- =============================================================================
-- Seed de desarrollo local
-- =============================================================================
-- Usuarios demo (contraseña: Demo1234!)
--   admin@pedidosya.local / comercio@pedidosya.local
--   repartidor@pedidosya.local / cliente@pedidosya.local
--
-- NUNCA ejecutar contra producción.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Usuarios de Auth
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-4111-8111-111111111111',
    'authenticated', 'authenticated', 'admin@pedidosya.local',
    extensions.crypt('Demo1234!', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Admin Demo","role":"admin"}'::jsonb,
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-4222-8222-222222222222',
    'authenticated', 'authenticated', 'comercio@pedidosya.local',
    extensions.crypt('Demo1234!', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Doña Rosa","role":"comercio","phone":"0981 111 222"}'::jsonb,
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '33333333-3333-4333-8333-333333333333',
    'authenticated', 'authenticated', 'repartidor@pedidosya.local',
    extensions.crypt('Demo1234!', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Miguel Repartidor","role":"repartidor","phone":"0982 222 333"}'::jsonb,
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '44444444-4444-4444-8444-444444444444',
    'authenticated', 'authenticated', 'cliente@pedidosya.local',
    extensions.crypt('Demo1234!', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Ana Cliente","role":"cliente","phone":"0983 333 444"}'::jsonb,
    now(), now(), '', '', '', ''
  )
on conflict (id) do nothing;

-- Identidades de email (necesarias para iniciar sesión)
insert into auth.identities (
  id, user_id, provider_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
values
  (gen_random_uuid(), '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   '{"sub":"11111111-1111-4111-8111-111111111111","email":"admin@pedidosya.local","email_verified":true}'::jsonb,
   'email', now(), now(), now()),
  (gen_random_uuid(), '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222',
   '{"sub":"22222222-2222-4222-8222-222222222222","email":"comercio@pedidosya.local","email_verified":true}'::jsonb,
   'email', now(), now(), now()),
  (gen_random_uuid(), '33333333-3333-4333-8333-333333333333', '33333333-3333-4333-8333-333333333333',
   '{"sub":"33333333-3333-4333-8333-333333333333","email":"repartidor@pedidosya.local","email_verified":true}'::jsonb,
   'email', now(), now(), now()),
  (gen_random_uuid(), '44444444-4444-4444-8444-444444444444', '44444444-4444-4444-8444-444444444444',
   '{"sub":"44444444-4444-4444-8444-444444444444","email":"cliente@pedidosya.local","email_verified":true}'::jsonb,
   'email', now(), now(), now())
on conflict do nothing;

-- El trigger solo permite roles públicos al registrarse; el admin se asigna aquí.
update public.profiles
set role = 'admin', full_name = 'Admin Demo'
where id = '11111111-1111-4111-8111-111111111111';

-- Repartidor demo verificado y disponible
update public.driver_profiles
set is_verified = true,
    is_available = true,
    latitude = -25.2900,
    longitude = -57.6450,
    last_location_at = now()
where id = '33333333-3333-4333-8333-333333333333';

-- ---------------------------------------------------------------------------
-- Dirección del cliente
-- ---------------------------------------------------------------------------
insert into public.customer_addresses (
  id, customer_id, label, address_line, reference, latitude, longitude, is_default
)
values (
  '99999999-9999-4999-8999-999999999001',
  '44444444-4444-4444-8444-444444444444',
  'Casa',
  'Av. Mcal. López 1234, Asunción',
  'Portón gris, timbre 2',
  -25.2950,
  -57.6400,
  true
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Comercio demo
-- ---------------------------------------------------------------------------
insert into public.merchants (
  id, owner_id, name, description, phone, address_line,
  latitude, longitude, delivery_radius_meters, is_active, rating
)
values (
  '55555555-5555-4555-8555-555555555555',
  '22222222-2222-4222-8222-222222222222',
  'Lo de Doña Rosa',
  'Comida casera, empanadas y milanesas del día.',
  '0981 111 222',
  'Palma 450, Asunción',
  -25.2867,
  -57.6470,
  5000,
  true,
  4.80
)
on conflict (id) do nothing;

insert into public.delivery_zones (merchant_id, name, area, delivery_fee, min_order_total, is_active)
select
  '55555555-5555-4555-8555-555555555555',
  'Centro de Asunción',
  extensions.st_buffer(
    extensions.st_setsrid(extensions.st_makepoint(-57.6470, -25.2867), 4326)::extensions.geometry,
    0.045
  )::extensions.geography,
  10000,
  30000,
  true
where not exists (
  select 1 from public.delivery_zones
  where merchant_id = '55555555-5555-4555-8555-555555555555'
);

-- ---------------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------------
insert into public.product_categories (id, merchant_id, name, sort_order)
values (
  '66666666-6666-4666-8666-666666666666',
  '55555555-5555-4555-8555-555555555555',
  'Platos principales',
  1
)
on conflict (id) do nothing;

insert into public.products (
  id, merchant_id, category_id, name, description, price, is_available
)
values
  (
    '77777777-7777-4777-8777-777777777001',
    '55555555-5555-4555-8555-555555555555',
    '66666666-6666-4666-8666-666666666666',
    'Milanesa con papas',
    'Milanesa de carne con guarnición de papas fritas.',
    35000, true
  ),
  (
    '77777777-7777-4777-8777-777777777002',
    '55555555-5555-4555-8555-555555555555',
    '66666666-6666-4666-8666-666666666666',
    'Empanadas de carne (3 unidades)',
    'Empanadas caseras recién horneadas.',
    28000, true
  ),
  (
    '77777777-7777-4777-8777-777777777003',
    '55555555-5555-4555-8555-555555555555',
    '66666666-6666-4666-8666-666666666666',
    'Ensalada César',
    'Lechuga, pollo grillado, crutones y aderezo César.',
    32000, true
  ),
  (
    '77777777-7777-4777-8777-777777777004',
    '55555555-5555-4555-8555-555555555555',
    null,
    'Postre del día',
    'Consultar disponibilidad.',
    15000, true
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Pedido demo (pendiente, pago en efectivo con cambio)
-- ---------------------------------------------------------------------------
insert into public.orders (
  id, customer_id, merchant_id, status, payment_method,
  delivery_address_line, delivery_reference,
  delivery_latitude, delivery_longitude,
  subtotal, delivery_fee, total, cash_received, notes
)
values (
  '88888888-8888-4888-8888-888888888888',
  '44444444-4444-4444-8444-444444444444',
  '55555555-5555-4555-8555-555555555555',
  'pendiente',
  'efectivo',
  'Av. Mcal. López 1234, Asunción',
  'Portón gris, timbre 2',
  -25.2950,
  -57.6400,
  98000,
  10000,
  108000,
  120000,
  'Sin cebolla en la ensalada, por favor.'
)
on conflict (id) do nothing;

insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
values
  (
    '88888888-8888-4888-8888-888888888888',
    '77777777-7777-4777-8777-777777777001',
    'Milanesa con papas',
    35000,
    2
  ),
  (
    '88888888-8888-4888-8888-888888888888',
    '77777777-7777-4777-8777-777777777002',
    'Empanadas de carne (3 unidades)',
    28000,
    1
  )
on conflict do nothing;
