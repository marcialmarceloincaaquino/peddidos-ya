-- =============================================================================
-- 0004 · Row Level Security por rol
-- =============================================================================
-- Los pedidos NO se crean ni actualizan con INSERT/UPDATE directo: pasan por
-- las RPC security definer de 0003. RLS protege la lectura y la administración.
-- =============================================================================

-- Un repartidor no puede auto-verificarse ni cambiarse el rating
create or replace function public.protect_driver_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.is_verified := old.is_verified;
    new.rating := old.rating;
  end if;
  return new;
end;
$$;

create trigger driver_profiles_protect_fields
  before update on public.driver_profiles
  for each row execute function public.protect_driver_fields();

alter table public.profiles enable row level security;
alter table public.merchants enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.driver_profiles enable row level security;
alter table public.driver_locations enable row level security;
alter table public.delivery_zones enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles_admin_all"
  on public.profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- merchants
-- ---------------------------------------------------------------------------
create policy "merchants_select_public"
  on public.merchants for select
  to anon, authenticated
  using (is_active or owner_id = auth.uid() or public.is_admin());

create policy "merchants_insert_owner"
  on public.merchants for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and public.current_user_role() in ('comercio', 'admin')
  );

create policy "merchants_update_owner"
  on public.merchants for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy "merchants_delete_admin"
  on public.merchants for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- product_categories / products
-- ---------------------------------------------------------------------------
create policy "product_categories_select"
  on public.product_categories for select
  to anon, authenticated
  using (exists (
    select 1 from public.merchants m
    where m.id = product_categories.merchant_id
      and (m.is_active or m.owner_id = auth.uid() or public.is_admin())
  ));

create policy "product_categories_write_owner"
  on public.product_categories for all
  to authenticated
  using (exists (
    select 1 from public.merchants m
    where m.id = product_categories.merchant_id
      and (m.owner_id = auth.uid() or public.is_admin())
  ))
  with check (exists (
    select 1 from public.merchants m
    where m.id = product_categories.merchant_id
      and (m.owner_id = auth.uid() or public.is_admin())
  ));

create policy "products_select"
  on public.products for select
  to anon, authenticated
  using (exists (
    select 1 from public.merchants m
    where m.id = products.merchant_id
      and (m.is_active or m.owner_id = auth.uid() or public.is_admin())
  ));

create policy "products_write_owner"
  on public.products for all
  to authenticated
  using (exists (
    select 1 from public.merchants m
    where m.id = products.merchant_id
      and (m.owner_id = auth.uid() or public.is_admin())
  ))
  with check (exists (
    select 1 from public.merchants m
    where m.id = products.merchant_id
      and (m.owner_id = auth.uid() or public.is_admin())
  ));

-- ---------------------------------------------------------------------------
-- customer_addresses (solo el dueño)
-- ---------------------------------------------------------------------------
create policy "customer_addresses_owner_all"
  on public.customer_addresses for all
  to authenticated
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());

-- ---------------------------------------------------------------------------
-- orders (lectura por participantes; escritura solo admin / RPC)
-- ---------------------------------------------------------------------------
create policy "orders_select_participants"
  on public.orders for select
  to authenticated
  using (
    customer_id = auth.uid()
    or driver_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.merchants m
      where m.id = orders.merchant_id and m.owner_id = auth.uid()
    )
    or (
      status = 'listo_para_recoger'
      and driver_id is null
      and public.current_user_role() = 'repartidor'
    )
  );

create policy "orders_update_admin"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "orders_delete_admin"
  on public.orders for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- order_items
-- ---------------------------------------------------------------------------
create policy "order_items_select_participants"
  on public.order_items for select
  to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and (
        o.customer_id = auth.uid()
        or o.driver_id = auth.uid()
        or public.is_admin()
        or exists (
          select 1 from public.merchants m
          where m.id = o.merchant_id and m.owner_id = auth.uid()
        )
        or (
          o.status = 'listo_para_recoger'
          and o.driver_id is null
          and public.current_user_role() = 'repartidor'
        )
      )
  ));

-- ---------------------------------------------------------------------------
-- order_status_history
-- ---------------------------------------------------------------------------
create policy "order_status_history_select_participants"
  on public.order_status_history for select
  to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_status_history.order_id
      and (
        o.customer_id = auth.uid()
        or o.driver_id = auth.uid()
        or public.is_admin()
        or exists (
          select 1 from public.merchants m
          where m.id = o.merchant_id and m.owner_id = auth.uid()
        )
      )
  ));

-- ---------------------------------------------------------------------------
-- driver_profiles
-- ---------------------------------------------------------------------------
create policy "driver_profiles_select_self_or_participants"
  on public.driver_profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.driver_id = driver_profiles.id
        and (
          o.customer_id = auth.uid()
          or exists (
            select 1 from public.merchants m
            where m.id = o.merchant_id and m.owner_id = auth.uid()
          )
        )
    )
  );

create policy "driver_profiles_insert_self"
  on public.driver_profiles for insert
  to authenticated
  with check (id = auth.uid() and public.current_user_role() = 'repartidor');

create policy "driver_profiles_update_self"
  on public.driver_profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "driver_profiles_admin_all"
  on public.driver_profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- driver_locations (seguimiento en vivo)
-- ---------------------------------------------------------------------------
create policy "driver_locations_insert_self"
  on public.driver_locations for insert
  to authenticated
  with check (driver_id = auth.uid());

create policy "driver_locations_select_participants"
  on public.driver_locations for select
  to authenticated
  using (
    driver_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.driver_id = driver_locations.driver_id
        and o.status = 'en_camino'
    )
  );

-- ---------------------------------------------------------------------------
-- delivery_zones
-- ---------------------------------------------------------------------------
create policy "delivery_zones_select"
  on public.delivery_zones for select
  to anon, authenticated
  using (is_active or exists (
    select 1 from public.merchants m
    where m.id = delivery_zones.merchant_id
      and (m.owner_id = auth.uid() or public.is_admin())
  ));

create policy "delivery_zones_write_owner"
  on public.delivery_zones for all
  to authenticated
  using (exists (
    select 1 from public.merchants m
    where m.id = delivery_zones.merchant_id
      and (m.owner_id = auth.uid() or public.is_admin())
  ))
  with check (exists (
    select 1 from public.merchants m
    where m.id = delivery_zones.merchant_id
      and (m.owner_id = auth.uid() or public.is_admin())
  ));
