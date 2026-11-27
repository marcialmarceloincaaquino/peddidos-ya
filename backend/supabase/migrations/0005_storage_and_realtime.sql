-- =============================================================================
-- 0005 · Storage (comprobantes QR / imágenes) y Realtime
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-proofs',
  'payment-proofs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Políticas de Storage
-- Convención: {auth.uid()}/archivo.jpg  |  {merchant_id}/producto.jpg
-- ---------------------------------------------------------------------------
create policy "payment_proofs_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "payment_proofs_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-proofs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy "payment_proofs_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Imágenes de productos: lectura pública, escritura solo del comercio dueño.
-- El backend (service_role) puede generar URLs firmadas para comprobantes.
create policy "product_images_select_public"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

create policy "product_images_write_owner"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.merchants m
      where m.id::text = (storage.foldername(name))[1]
        and (m.owner_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.merchants m
      where m.id::text = (storage.foldername(name))[1]
        and (m.owner_id = auth.uid() or public.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end;
$$;

do $$
declare
  v_table text;
begin
  foreach v_table in array array['orders', 'order_status_history', 'driver_locations', 'products']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    exception
      when duplicate_object then null;
      when undefined_object then null;
    end;
  end loop;
end;
$$;

-- Enviar el registro completo (old + new) en updates de pedidos
alter table public.orders replica identity full;
alter table public.driver_locations replica identity full;
