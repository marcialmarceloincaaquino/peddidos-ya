-- =============================================================================
-- 0001 · Extensiones y enums del dominio
-- =============================================================================
-- PostGIS es la fuente de verdad para distancias y radios de entrega.
create schema if not exists extensions;

create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- Roles de la plataforma
create type public.user_role as enum ('cliente', 'comercio', 'repartidor', 'admin');

-- Ciclo de vida estricto del pedido
create type public.order_status as enum (
  'pendiente',
  'aceptado',
  'listo_para_recoger',
  'en_camino',
  'entregado',
  'cancelado'
);

-- Métodos de pago priorizados por el negocio
create type public.payment_method as enum ('efectivo', 'qr');

create type public.payment_status as enum ('pendiente', 'confirmado', 'rechazado');
