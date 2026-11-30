-- =============================================================================
-- 0001 · Fase 3: regionalización a Llallagua (Potosí, Bolivia)
-- =============================================================================
-- Migración incremental para bases creadas con `schema.sql` antes de la Fase 3.
-- Ejecutar con: psql "$DATABASE_URL" -f backend/database/migrations/0001_llallagua.sql

alter table stores
  add column if not exists qr_image_url text;

alter table orders
  add column if not exists delivery_zone text;

alter table orders
  add column if not exists delivery_reference text;

comment on column stores.qr_image_url is
  'URL pública del QR bancario del comercio (Yape / Tigo Money / QR Simple Bolivia).';

comment on column orders.delivery_zone is
  'Zona o barrio de referencia de Llallagua (id de LALLAGUA_ZONES).';

comment on column orders.delivery_reference is
  'Referencia visual de la casa para el repartidor.';
