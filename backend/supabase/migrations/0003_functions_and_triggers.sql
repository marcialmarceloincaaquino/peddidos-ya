-- =============================================================================
-- 0003 · Funciones, triggers y RPC de negocio
-- =============================================================================
-- Toda la lógica transaccional vive aquí (security definer) y se apoya en RLS
-- para el acceso directo a tablas desde PostgREST.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers de autorización
-- ---------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

-- ---------------------------------------------------------------------------
-- Triggers genéricos
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.sync_location()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if new.latitude is null or new.longitude is null then
    new.location := null;
  else
    new.location := extensions.st_setsrid(
      extensions.st_makepoint(new.longitude, new.latitude), 4326
    )::extensions.geography;
  end if;
  return new;
end;
$$;

create or replace function public.sync_order_delivery_location()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  new.delivery_location := extensions.st_setsrid(
    extensions.st_makepoint(new.delivery_longitude, new.delivery_latitude), 4326
  )::extensions.geography;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Alta automática de perfil al registrarse en Supabase Auth
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role := 'cliente';
  v_raw_role text := new.raw_user_meta_data ->> 'role';
  v_full_name text;
begin
  if v_raw_role in ('cliente', 'comercio', 'repartidor') then
    v_role := v_raw_role::public.user_role;
  end if;

  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Usuario'
  );

  insert into public.profiles (id, role, full_name, phone, avatar_url)
  values (
    new.id,
    v_role,
    v_full_name,
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '')
  )
  on conflict (id) do nothing;

  if v_role = 'repartidor' then
    insert into public.driver_profiles (id)
    values (new.id)
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

-- Un usuario no puede ascenderse a admin/comercio por su cuenta
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and new.role is distinct from old.role
     and not public.is_admin() then
    raise exception 'No tienes permisos para cambiar tu rol';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Totales del pedido a partir de sus ítems
-- ---------------------------------------------------------------------------
create or replace function public.refresh_order_totals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_subtotal numeric(12, 2);
begin
  if tg_op = 'DELETE' then
    v_order_id := old.order_id;
  else
    v_order_id := new.order_id;
  end if;

  select coalesce(sum(oi.line_total), 0)
  into v_subtotal
  from public.order_items oi
  where oi.order_id = v_order_id;

  update public.orders o
  set subtotal = v_subtotal,
      total = v_subtotal + o.delivery_fee
  where o.id = v_order_id;

  return null;
end;
$$;

-- Calcula el cambio del pago en efectivo (se dispara al cambiar el total)
create or replace function public.refresh_order_change()
returns trigger
language plpgsql
as $$
begin
  if new.payment_method = 'efectivo' and new.cash_received is not null then
    new.change_amount := round(new.cash_received - new.total, 2);
  else
    new.change_amount := null;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Máquina de estados del pedido
-- ---------------------------------------------------------------------------
create or replace function public.enforce_order_transition()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_allowed public.order_status[];
begin
  if new.status = old.status then
    return new;
  end if;

  v_allowed := case old.status
    when 'pendiente' then array['aceptado', 'cancelado']::public.order_status[]
    when 'aceptado' then array['listo_para_recoger', 'cancelado']::public.order_status[]
    when 'listo_para_recoger' then array['en_camino', 'cancelado']::public.order_status[]
    when 'en_camino' then array['entregado', 'cancelado']::public.order_status[]
    else array[]::public.order_status[]
  end;

  if not (new.status = any (v_allowed)) then
    raise exception 'Transición de estado inválida: % -> %', old.status, new.status;
  end if;

  if new.status = 'aceptado' then
    new.accepted_at := coalesce(new.accepted_at, now());
  elsif new.status = 'listo_para_recoger' then
    new.ready_at := coalesce(new.ready_at, now());
  elsif new.status = 'en_camino' then
    if new.driver_id is null then
      raise exception 'El pedido necesita un repartidor asignado';
    end if;
    new.picked_up_at := coalesce(new.picked_up_at, now());
  elsif new.status = 'entregado' then
    new.delivered_at := coalesce(new.delivered_at, now());
    if new.payment_method = 'efectivo' and new.cash_received is not null then
      new.payment_status := 'confirmado';
    end if;
  elsif new.status = 'cancelado' then
    if new.cancellation_reason is null or length(trim(new.cancellation_reason)) = 0 then
      raise exception 'Debes indicar el motivo de cancelación';
    end if;
    new.cancelled_at := coalesce(new.cancelled_at, now());
  end if;

  return new;
end;
$$;

create or replace function public.log_order_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, status, changed_by, note)
    values (new.id, new.status, auth.uid(), 'Pedido creado');
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, changed_by)
    values (new.id, new.status, auth.uid());
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: crear pedido (cliente)
-- ---------------------------------------------------------------------------
create or replace function public.create_order(
  p_merchant_id uuid,
  p_items jsonb,
  p_payment_method public.payment_method,
  p_cash_received numeric,
  p_address_line text,
  p_address_reference text,
  p_lat double precision,
  p_lng double precision,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_customer_id uuid := auth.uid();
  v_merchant public.merchants%rowtype;
  v_product public.products%rowtype;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_order_id uuid;
  v_subtotal numeric(12, 2) := 0;
  v_delivery_fee numeric(12, 2) := 0;
  v_min_order_total numeric(12, 2) := 0;
  v_total numeric(12, 2);
  v_point extensions.geography(Point, 4326);
begin
  if v_customer_id is null then
    raise exception 'Debes iniciar sesión para crear un pedido';
  end if;

  if p_lat is null or p_lng is null
     or p_lat not between -90 and 90
     or p_lng not between -180 and 180 then
    raise exception 'Coordenadas de entrega inválidas';
  end if;

  if p_address_line is null or length(trim(p_address_line)) = 0 then
    raise exception 'La dirección de entrega es obligatoria';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido debe tener al menos un producto';
  end if;

  select * into v_merchant
  from public.merchants
  where id = p_merchant_id and is_active;

  if not found then
    raise exception 'El comercio no está disponible';
  end if;

  v_point := extensions.st_setsrid(
    extensions.st_makepoint(p_lng, p_lat), 4326
  )::extensions.geography;

  if not extensions.st_dwithin(v_merchant.location, v_point, v_merchant.delivery_radius_meters) then
    raise exception 'La dirección está fuera del radio de entrega del comercio';
  end if;

  select z.delivery_fee, z.min_order_total
  into v_delivery_fee, v_min_order_total
  from public.delivery_zones z
  where z.merchant_id = p_merchant_id
    and z.is_active
    and extensions.st_covers(z.area, v_point)
  order by z.delivery_fee asc
  limit 1;

  v_delivery_fee := coalesce(v_delivery_fee, 0);
  v_min_order_total := coalesce(v_min_order_total, 0);

  -- Primera pasada: validar productos y calcular subtotal con precios del servidor
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := coalesce((v_item ->> 'quantity')::integer, 0);

    if v_quantity <= 0 or v_quantity > 100 then
      raise exception 'Cantidad inválida para el producto %', v_product_id;
    end if;

    select * into v_product
    from public.products
    where id = v_product_id
      and merchant_id = p_merchant_id
      and is_available;

    if not found then
      raise exception 'Producto % no disponible en este comercio', v_product_id;
    end if;

    v_subtotal := v_subtotal + round(v_product.price * v_quantity, 2);
  end loop;

  if v_subtotal <= 0 then
    raise exception 'El total del pedido debe ser mayor a cero';
  end if;

  if v_min_order_total > 0 and v_subtotal < v_min_order_total then
    raise exception 'El pedido mínimo para esta zona es %', v_min_order_total;
  end if;

  v_total := v_subtotal + v_delivery_fee;

  if p_payment_method = 'efectivo' then
    if p_cash_received is null then
      raise exception 'Debes indicar con cuánto efectivo pagará el cliente';
    end if;
    if p_cash_received < v_total then
      raise exception 'El efectivo recibido es menor al total del pedido';
    end if;
  end if;

  insert into public.orders (
    customer_id, merchant_id, status, payment_method,
    delivery_address_line, delivery_reference,
    delivery_latitude, delivery_longitude, delivery_location,
    notes, subtotal, delivery_fee, total, cash_received
  )
  values (
    v_customer_id, p_merchant_id, 'pendiente', p_payment_method,
    p_address_line, p_address_reference,
    p_lat, p_lng,
    extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    p_notes, v_subtotal, v_delivery_fee, v_total,
    case when p_payment_method = 'efectivo' then p_cash_received else null end
  )
  returning id into v_order_id;

  -- Segunda pasada: snapshot de ítems
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;

    select * into v_product
    from public.products
    where id = v_product_id and merchant_id = p_merchant_id;

    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity, notes)
    values (
      v_order_id,
      v_product.id,
      v_product.name,
      v_product.price,
      v_quantity,
      nullif(trim(v_item ->> 'notes'), '')
    );
  end loop;

  return v_order_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: comercios y repartidores cercanos (PostGIS)
-- ---------------------------------------------------------------------------
create or replace function public.nearby_merchants(
  p_lat double precision,
  p_lng double precision,
  p_radius_meters double precision default 5000
)
returns table (
  id uuid,
  name text,
  description text,
  logo_url text,
  address_line text,
  latitude double precision,
  longitude double precision,
  delivery_radius_meters integer,
  rating numeric,
  is_active boolean,
  distance_meters double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with point as (
    select extensions.st_setsrid(
      extensions.st_makepoint(p_lng, p_lat), 4326
    )::extensions.geography as location
  )
  select
    m.id,
    m.name,
    m.description,
    m.logo_url,
    m.address_line,
    m.latitude,
    m.longitude,
    m.delivery_radius_meters,
    m.rating,
    m.is_active,
    extensions.st_distance(m.location, point.location)::double precision as distance_meters
  from public.merchants m
  cross join point
  where m.is_active
    and extensions.st_dwithin(m.location, point.location, p_radius_meters)
  order by distance_meters asc
  limit 100;
$$;

create or replace function public.nearby_drivers(
  p_lat double precision,
  p_lng double precision,
  p_radius_meters double precision default 3000
)
returns table (
  id uuid,
  full_name text,
  vehicle_type text,
  latitude double precision,
  longitude double precision,
  distance_meters double precision,
  rating numeric,
  is_available boolean
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;

  return query
  with point as (
    select extensions.st_setsrid(
      extensions.st_makepoint(p_lng, p_lat), 4326
    )::extensions.geography as location
  )
  select
    d.id,
    coalesce(p.full_name, 'Repartidor') as full_name,
    d.vehicle_type,
    d.latitude,
    d.longitude,
    extensions.st_distance(d.location, point.location)::double precision as distance_meters,
    d.rating,
    d.is_available
  from public.driver_profiles d
  join public.profiles p on p.id = d.id
  cross join point
  where d.location is not null
    and d.is_available
    and d.is_verified
    and extensions.st_dwithin(d.location, point.location, p_radius_meters)
  order by distance_meters asc
  limit 50;
end;
$$;

create or replace function public.available_orders_for_driver(
  p_lat double precision,
  p_lng double precision,
  p_radius_meters double precision default 5000
)
returns table (
  id uuid,
  code text,
  merchant_id uuid,
  merchant_name text,
  merchant_address_line text,
  merchant_latitude double precision,
  merchant_longitude double precision,
  delivery_latitude double precision,
  delivery_longitude double precision,
  delivery_address_line text,
  delivery_fee numeric,
  total numeric,
  payment_method public.payment_method,
  distance_meters double precision,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_role public.user_role := public.current_user_role();
begin
  if v_role not in ('repartidor', 'admin') then
    raise exception 'Solo los repartidores pueden ver pedidos disponibles';
  end if;

  return query
  with point as (
    select extensions.st_setsrid(
      extensions.st_makepoint(p_lng, p_lat), 4326
    )::extensions.geography as location
  )
  select
    o.id,
    o.code,
    m.id,
    m.name,
    m.address_line,
    m.latitude,
    m.longitude,
    o.delivery_latitude,
    o.delivery_longitude,
    o.delivery_address_line,
    o.delivery_fee,
    o.total,
    o.payment_method,
    extensions.st_distance(m.location, point.location)::double precision as distance_meters,
    o.created_at
  from public.orders o
  join public.merchants m on m.id = o.merchant_id
  cross join point
  where o.status = 'listo_para_recoger'
    and o.driver_id is null
    and extensions.st_dwithin(m.location, point.location, p_radius_meters)
  order by distance_meters asc, o.created_at asc
  limit 50;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: transiciones desde el comercio
-- ---------------------------------------------------------------------------
create or replace function public.merchant_accept_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado';
  end if;

  if not (public.is_admin() or exists (
    select 1 from public.merchants m
    where m.id = v_order.merchant_id and m.owner_id = auth.uid()
  )) then
    raise exception 'No autorizado para gestionar este pedido';
  end if;

  if v_order.status <> 'pendiente' then
    raise exception 'Solo se pueden aceptar pedidos pendientes';
  end if;

  update public.orders set status = 'aceptado' where id = p_order_id;
end;
$$;

create or replace function public.merchant_mark_ready(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado';
  end if;

  if not (public.is_admin() or exists (
    select 1 from public.merchants m
    where m.id = v_order.merchant_id and m.owner_id = auth.uid()
  )) then
    raise exception 'No autorizado para gestionar este pedido';
  end if;

  if v_order.status <> 'aceptado' then
    raise exception 'Solo se puede marcar como listo un pedido aceptado';
  end if;

  update public.orders set status = 'listo_para_recoger' where id = p_order_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: repartidores
-- ---------------------------------------------------------------------------
create or replace function public.driver_accept_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_driver public.driver_profiles%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;

  select * into v_driver
  from public.driver_profiles
  where id = auth.uid()
  for update;

  if not found then
    raise exception 'No tienes perfil de repartidor';
  end if;

  if not v_driver.is_verified then
    raise exception 'Tu cuenta de repartidor aún no está verificada';
  end if;

  if not v_driver.is_available then
    raise exception 'Debes ponerte disponible para aceptar pedidos';
  end if;

  if exists (
    select 1 from public.orders o
    where o.driver_id = auth.uid() and o.status = 'en_camino'
  ) then
    raise exception 'Ya tienes un pedido en curso';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado';
  end if;

  if v_order.status <> 'listo_para_recoger' or v_order.driver_id is not null then
    raise exception 'Este pedido ya no está disponible';
  end if;

  update public.orders
  set driver_id = auth.uid(), status = 'en_camino'
  where id = p_order_id;

  update public.driver_profiles
  set is_available = false
  where id = auth.uid();
end;
$$;

create or replace function public.driver_mark_delivered(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado';
  end if;

  if not (public.is_admin() or v_order.driver_id = auth.uid()) then
    raise exception 'No autorizado para finalizar este pedido';
  end if;

  if v_order.status <> 'en_camino' then
    raise exception 'El pedido no está en camino';
  end if;

  update public.orders set status = 'entregado' where id = p_order_id;

  if v_order.driver_id is not null then
    update public.driver_profiles
    set is_available = true
    where id = v_order.driver_id;
  end if;
end;
$$;

create or replace function public.driver_update_location(
  p_lat double precision,
  p_lng double precision
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_point extensions.geography(Point, 4326);
begin
  if auth.uid() is null or public.current_user_role() <> 'repartidor' then
    raise exception 'Solo los repartidores pueden actualizar su ubicación';
  end if;

  if p_lat is null or p_lng is null
     or p_lat not between -90 and 90
     or p_lng not between -180 and 180 then
    raise exception 'Coordenadas inválidas';
  end if;

  v_point := extensions.st_setsrid(
    extensions.st_makepoint(p_lng, p_lat), 4326
  )::extensions.geography;

  update public.driver_profiles
  set latitude = p_lat,
      longitude = p_lng,
      location = v_point,
      last_location_at = now()
  where id = auth.uid();

  if not found then
    raise exception 'No tienes perfil de repartidor';
  end if;

  insert into public.driver_locations (driver_id, latitude, longitude, location)
  values (auth.uid(), p_lat, p_lng, v_point);

  -- Limpieza de histórico antiguo (se conservan las últimas 2 horas)
  delete from public.driver_locations
  where driver_id = auth.uid()
    and recorded_at < now() - interval '2 hours';
end;
$$;

create or replace function public.set_driver_availability(p_available boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.current_user_role() <> 'repartidor' then
    raise exception 'Solo los repartidores pueden cambiar su disponibilidad';
  end if;

  update public.driver_profiles
  set is_available = p_available
  where id = auth.uid();

  if not found then
    raise exception 'No tienes perfil de repartidor';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: cancelación (motivo obligatorio) y pagos
-- ---------------------------------------------------------------------------
create or replace function public.cancel_order(p_order_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_role public.user_role := public.current_user_role();
begin
  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'Debes indicar el motivo de cancelación';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado';
  end if;

  if v_role = 'cliente' and v_order.customer_id <> auth.uid() then
    raise exception 'No autorizado';
  elsif v_role = 'comercio' and not exists (
    select 1 from public.merchants m
    where m.id = v_order.merchant_id and m.owner_id = auth.uid()
  ) then
    raise exception 'No autorizado';
  elsif v_role = 'repartidor' and v_order.driver_id <> auth.uid() then
    raise exception 'No autorizado';
  elsif v_role is null then
    raise exception 'No autorizado';
  end if;

  if v_role = 'cliente' and v_order.status not in ('pendiente', 'aceptado') then
    raise exception 'Ya no puedes cancelar este pedido';
  end if;

  if v_role = 'repartidor' and v_order.status <> 'en_camino' then
    raise exception 'Solo puedes cancelar el pedido que tienes en camino';
  end if;

  if v_order.status in ('entregado', 'cancelado') then
    raise exception 'El pedido ya está finalizado';
  end if;

  update public.orders
  set status = 'cancelado', cancellation_reason = trim(p_reason)
  where id = p_order_id;

  if v_order.driver_id is not null then
    update public.driver_profiles
    set is_available = true
    where id = v_order.driver_id;
  end if;
end;
$$;

create or replace function public.confirm_order_payment(
  p_order_id uuid,
  p_approved boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado';
  end if;

  if not (public.is_admin() or exists (
    select 1 from public.merchants m
    where m.id = v_order.merchant_id and m.owner_id = auth.uid()
  )) then
    raise exception 'No autorizado para confirmar este pago';
  end if;

  if v_order.payment_method <> 'qr' then
    raise exception 'Solo los pagos por QR requieren confirmación';
  end if;

  if p_approved and v_order.payment_proof_url is null then
    raise exception 'El cliente aún no subió el comprobante';
  end if;

  update public.orders
  set payment_status = case when p_approved then 'confirmado' else 'rechazado' end
  where id = p_order_id;
end;
$$;

-- Cotización previa (carrito): mismos precios/zonas que create_order
create or replace function public.quote_order(
  p_merchant_id uuid,
  p_items jsonb,
  p_lat double precision,
  p_lng double precision
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_merchant public.merchants%rowtype;
  v_product public.products%rowtype;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_subtotal numeric(12, 2) := 0;
  v_delivery_fee numeric(12, 2) := 0;
  v_min_order_total numeric(12, 2) := 0;
  v_point extensions.geography(Point, 4326);
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido debe tener al menos un producto';
  end if;

  select * into v_merchant
  from public.merchants
  where id = p_merchant_id and is_active;

  if not found then
    raise exception 'El comercio no está disponible';
  end if;

  v_point := extensions.st_setsrid(
    extensions.st_makepoint(p_lng, p_lat), 4326
  )::extensions.geography;

  if not extensions.st_dwithin(v_merchant.location, v_point, v_merchant.delivery_radius_meters) then
    raise exception 'La dirección está fuera del radio de entrega del comercio';
  end if;

  select z.delivery_fee, z.min_order_total
  into v_delivery_fee, v_min_order_total
  from public.delivery_zones z
  where z.merchant_id = p_merchant_id
    and z.is_active
    and extensions.st_covers(z.area, v_point)
  order by z.delivery_fee asc
  limit 1;

  v_delivery_fee := coalesce(v_delivery_fee, 0);
  v_min_order_total := coalesce(v_min_order_total, 0);

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := coalesce((v_item ->> 'quantity')::integer, 0);

    if v_quantity <= 0 then
      raise exception 'Cantidad inválida';
    end if;

    select * into v_product
    from public.products
    where id = v_product_id and merchant_id = p_merchant_id and is_available;

    if not found then
      raise exception 'Producto % no disponible en este comercio', v_product_id;
    end if;

    v_subtotal := v_subtotal + round(v_product.price * v_quantity, 2);
  end loop;

  return jsonb_build_object(
    'subtotal', v_subtotal,
    'delivery_fee', v_delivery_fee,
    'total', v_subtotal + v_delivery_fee,
    'min_order_total', v_min_order_total
  );
end;
$$;

create or replace function public.attach_payment_proof(
  p_order_id uuid,
  p_proof_url text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado';
  end if;

  if v_order.customer_id <> auth.uid() then
    raise exception 'No autorizado';
  end if;

  if v_order.payment_method <> 'qr' then
    raise exception 'Este pedido no es un pago por QR';
  end if;

  if v_order.status in ('entregado', 'cancelado') then
    raise exception 'El pedido ya está finalizado';
  end if;

  if p_proof_url is null or length(trim(p_proof_url)) = 0 then
    raise exception 'Debes adjuntar el comprobante';
  end if;

  update public.orders
  set payment_proof_url = p_proof_url,
      payment_status = 'pendiente'
  where id = p_order_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

create trigger merchants_set_updated_at
  before update on public.merchants
  for each row execute function public.set_updated_at();

create trigger merchants_sync_location
  before insert or update of latitude, longitude on public.merchants
  for each row execute function public.sync_location();

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger customer_addresses_sync_location
  before insert or update of latitude, longitude on public.customer_addresses
  for each row execute function public.sync_location();

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create trigger orders_sync_delivery_location
  before insert or update of delivery_latitude, delivery_longitude on public.orders
  for each row execute function public.sync_order_delivery_location();

create trigger orders_refresh_change
  before insert or update of cash_received, total, payment_method on public.orders
  for each row execute function public.refresh_order_change();

create trigger orders_enforce_transition
  before update of status on public.orders
  for each row execute function public.enforce_order_transition();

create trigger orders_log_status
  after insert or update of status on public.orders
  for each row execute function public.log_order_status();

create trigger order_items_refresh_totals
  after insert or update or delete on public.order_items
  for each row execute function public.refresh_order_totals();

create trigger driver_profiles_set_updated_at
  before update on public.driver_profiles
  for each row execute function public.set_updated_at();

create trigger driver_profiles_sync_location
  before insert or update of latitude, longitude on public.driver_profiles
  for each row execute function public.sync_location();

create trigger driver_locations_sync_location
  before insert or update of latitude, longitude on public.driver_locations
  for each row execute function public.sync_location();

-- Alta de perfil cuando se crea un usuario en Supabase Auth
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
