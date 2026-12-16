-- Los Muertos Mezcal · esquema base (pegar en Supabase > SQL Editor)
create table if not exists orders (
  id bigint generated always as identity primary key,
  reference text unique not null,
  status text not null default 'pendiente_pago', -- pendiente_pago, nuevo, confirmado, programado, enviado, entregado, cancelado, pago_rechazado
  channel text default 'web',
  items jsonb not null,
  total numeric,
  customer_name text, customer_email text, customer_phone text, shipping_address jsonb,
  delivery_date date, notes text,
  mp_preference_id text, mp_payment_id text, paid_at timestamptz,
  created_at timestamptz default now()
);
create table if not exists expedientes (
  id bigint generated always as identity primary key,
  folio text unique not null, nombre text, ciudad text, email text, whatsapp text, cuando text,
  historia text not null, anonimo boolean default false,
  estado text default 'nueva', -- nueva, preseleccionada, leida_al_aire, ganadora, descartada
  created_at timestamptz default now()
);
create table if not exists subscribers (
  id bigint generated always as identity primary key,
  email text unique not null, source text, created_at timestamptz default now()
);
-- Solo el servidor (service role) escribe. Nadie lee desde el navegador.
alter table orders enable row level security;
alter table expedientes enable row level security;
alter table subscribers enable row level security;

-- Reseñas: entran como 'pendiente'; se publican al cambiar status a 'publicada'.
create table if not exists reviews (
  id bigserial primary key,
  created_at timestamptz default now(),
  product text not null check (product in ('blanca','negra','ceramica')),
  stars int not null check (stars between 1 and 5),
  name text not null,
  title text,
  body text not null,
  status text not null default 'pendiente' check (status in ('pendiente','publicada','rechazada'))
);
alter table reviews enable row level security;

-- v12: código de descuento usado en cada pedido
alter table orders add column if not exists discount_code text;

-- v16: cotizaciones de paquetes de cerámica (eventos, empresas, bodas)
create table if not exists cotizaciones (
  id bigserial primary key,
  created_at timestamptz default now(),
  qty text, color text, mode text, occasion text, event_date date,
  name text not null, company text, phone text not null, email text, message text,
  status text not null default 'nueva' check (status in ('nueva','cotizada','ganada','perdida'))
);
alter table cotizaciones enable row level security;

-- v23 · Stripe y envíos (se puede correr varias veces sin problema)
alter table orders add column if not exists stripe_session_id text;
alter table orders add column if not exists stripe_payment_intent text;
alter table orders add column if not exists payment_method text;
alter table orders add column if not exists discount_code text;
alter table orders add column if not exists carrier text default 'Tresguerras';
alter table orders add column if not exists tracking_number text;
alter table orders add column if not exists shipping_cost numeric;
alter table orders add column if not exists shipped_at timestamptz;
alter table orders add column if not exists delivered_at timestamptz;
alter table orders add column if not exists origin text; -- cdmx | cuernavaca (interno, nunca se muestra al cliente)
create index if not exists orders_status_idx on orders (status, created_at desc);
alter table cotizaciones add column if not exists tipo text default 'ceramica'; -- ceramica | kit

-- v24 · Cupón de 10% para la próxima compra (uno por compra pagada, de un solo uso)
create table if not exists cupones (
  code text primary key,                       -- LM-XXXXXX
  pct int not null default 10 check (pct between 1 and 50),
  status text not null default 'pendiente' check (status in ('pendiente','activo','usado','anulado')),
  order_ref text,                              -- pedido que lo generó
  stripe_session_id text,
  customer_email text, customer_name text, customer_phone text,
  created_at timestamptz default now(), activated_at timestamptz,
  used_at timestamptz, used_order_ref text     -- pedido donde se usó
);
alter table cupones enable row level security;
create index if not exists cupones_email_idx on cupones (lower(customer_email));
alter table orders add column if not exists next_coupon text;

-- v25 · Panel de pedidos (losmuertosmezcal.mx/panel)
alter table orders add column if not exists photos jsonb not null default '[]'::jsonb;   -- fotos de guía y paquete [{path, kind, at}]
alter table orders add column if not exists history jsonb not null default '[]'::jsonb;  -- cambios de estado, guías y mensajes enviados
alter table orders add column if not exists tracking_url text;                           -- liga de rastreo pegada a mano (opcional)
alter table orders add column if not exists internal_note text;                          -- nota interna, nunca la ve el cliente
alter table orders add column if not exists track_token text;                            -- liga privada de seguimiento /pedido?t=...
create unique index if not exists orders_track_token_idx on orders (track_token);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('envios', 'envios', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- v26 · Panel fase 2: inventario, ventas manuales y reseñas
create table if not exists inventario_movs (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  sku text not null check (sku in ('negra','blanca','espadin_sin','ceramica')),
  qty int not null,                                   -- positivo entra, negativo sale
  tipo text not null check (tipo in ('entrada','ajuste','venta_web','venta_manual','cancelacion','anulacion')),
  ref text,                                           -- pedido LM-... o venta VM-...
  nota text
);
alter table inventario_movs enable row level security;
create index if not exists inventario_movs_sku_idx on inventario_movs (sku);
create table if not exists ventas_manuales (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  fecha date not null default current_date,
  sku text not null check (sku in ('negra','blanca','espadin_sin','ceramica')),
  qty int not null check (qty between 1 and 500),
  precio numeric not null check (precio >= 0),
  total numeric not null check (total >= 0),
  cliente text, telefono text,
  pago text not null default 'efectivo' check (pago in ('efectivo','transferencia','tarjeta','otro')),
  nota text,
  anulada boolean not null default false
);
alter table ventas_manuales enable row level security;

-- v27 · Clientes y estrategia en el panel: mensajes mandados, recordatorios hechos o saltados, y notas por cliente
create table if not exists crm_toques (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  cliente text not null,                -- tel:5512345678 | mail:correo@x.com | nom:nombre
  tipo text not null,                   -- experiencia | resena | cupon | recompra | temporada-... | mensaje | confirmar | camino ...
  ref text,                             -- pedido, cupón o campaña
  estado text not null default 'hecho' check (estado in ('hecho','saltado')),
  texto text,                           -- el mensaje que se mandó
  hasta date                            -- si se saltó: no volver a sugerirlo antes de esta fecha
);
alter table crm_toques enable row level security;
create index if not exists crm_toques_cliente_idx on crm_toques (cliente, created_at desc);
create table if not exists crm_notas (
  cliente text primary key,
  nota text,
  updated_at timestamptz not null default now()
);
alter table crm_notas enable row level security;
