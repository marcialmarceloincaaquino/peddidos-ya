-- =============================================================================
-- 0006 · Llallagua: QR bancario del comercio y zona de entrega
-- =============================================================================
-- Panel web de comercios: cobro con Yape / Tigo Money / QR Simple Bolivia.
-- =============================================================================

alter table public.merchants
  add column if not exists qr_image_url text;

alter table public.orders
  add column if not exists delivery_zone text;

comment on column public.merchants.qr_image_url is
  'URL pública del QR bancario del comercio.';
comment on column public.orders.delivery_zone is
  'Zona o barrio de referencia de Llallagua (id de LALLAGUA_ZONES).';

-- ---------------------------------------------------------------------------
-- Bucket público para las imágenes de QR
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'merchant-qr',
  'merchant-qr',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "merchant_qr_select_public" on storage.objects;
create policy "merchant_qr_select_public"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'merchant-qr');

drop policy if exists "merchant_qr_write_owner" on storage.objects;
create policy "merchant_qr_write_owner"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'merchant-qr'
    and exists (
      select 1 from public.merchants m
      where m.id::text = (storage.foldername(name))[1]
        and (m.owner_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    bucket_id = 'merchant-qr'
    and exists (
      select 1 from public.merchants m
      where m.id::text = (storage.foldername(name))[1]
        and (m.owner_id = auth.uid() or public.is_admin())
    )
  );

-- Asegurar Realtime en pedidos para el tablero del comercio.
do $$
begin
  begin
    alter publication supabase_realtime add table public.orders;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;
end;
$$;
