-- ============================================================================
-- EconoMarket — Waze dos Supermercados (Supabase + PostGIS)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ============================================================================

create extension if not exists postgis;

-- 1. Supermercados (geocodificados 1 única vez por CNPJ)
create table if not exists public.stores (
  cnpj text primary key,
  trade_name text not null,
  address text,
  cep text,
  location geography(Point, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists stores_location_idx
  on public.stores using gist (location);

-- 2. Catálogo Global de Produtos Canônicos
create table if not exists public.canonical_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  normalized_name text not null,
  category text not null default 'Geral',
  unit text not null check (unit in ('UN', 'KG')),
  ean_gtin text unique,
  created_at timestamptz not null default now(),
  unique (normalized_name, unit)
);

create index if not exists canonical_products_norm_idx
  on public.canonical_products (normalized_name, unit);

-- 3. Aliases Aprendidos por Supermercado (ex: "CARNE BOV MOIDA 1A" -> "Carne Bovina Moída")
create table if not exists public.global_product_aliases (
  id uuid primary key default gen_random_uuid(),
  store_cnpj text not null references public.stores(cnpj) on delete cascade,
  raw_name text not null,
  normalized_raw_name text not null,
  canonical_product_id uuid not null references public.canonical_products(id) on delete cascade,
  confirmations_count int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_cnpj, normalized_raw_name)
);

-- 4. Observações Anônimas de Preço (sem CPF ou dados pessoais)
create table if not exists public.price_observations (
  id bigserial primary key,
  store_cnpj text not null references public.stores(cnpj) on delete cascade,
  canonical_product_id uuid not null references public.canonical_products(id) on delete cascade,
  unit_price numeric(10, 2) not null check (unit_price > 0),
  observed_at timestamptz not null default now(),
  source text not null check (source in ('qr_nfce', 'ocr_photo'))
);

create index if not exists price_obs_lookup_idx
  on public.price_observations (store_cnpj, canonical_product_id, observed_at desc);

-- ============================================================================
-- Segurança (Row Level Security)
-- ============================================================================
alter table public.stores enable row level security;
alter table public.canonical_products enable row level security;
alter table public.global_product_aliases enable row level security;
alter table public.price_observations enable row level security;

-- Leitura pública de preços anônimos de mercado
drop policy if exists "Public read stores" on public.stores;
create policy "Public read stores"
  on public.stores for select using (true);

drop policy if exists "Public read canonical_products" on public.canonical_products;
create policy "Public read canonical_products"
  on public.canonical_products for select using (true);

drop policy if exists "Public read global_product_aliases" on public.global_product_aliases;
create policy "Public read global_product_aliases"
  on public.global_product_aliases for select using (true);

drop policy if exists "Public read price_observations" on public.price_observations;
create policy "Public read price_observations"
  on public.price_observations for select using (true);

-- ============================================================================
-- RPC 1: Buscar observações recentes num raio geográfico (últimos 21 dias)
-- ============================================================================
create or replace function public.get_nearby_price_observations(
  p_lat double precision,
  p_lng double precision,
  p_radius_km double precision default 5,
  p_normalized_names text[] default '{}'
)
returns table (
  store_cnpj text,
  store_name text,
  distance_km double precision,
  canonical_name text,
  unit text,
  unit_price numeric,
  observed_at timestamptz
)
language sql
stable
security definer
as $$
  select
    s.cnpj as store_cnpj,
    s.trade_name as store_name,
    case
      when s.location is not null then
        round((st_distance(s.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) / 1000.0)::numeric, 2)::double precision
      else null
    end as distance_km,
    cp.name as canonical_name,
    cp.unit,
    po.unit_price,
    po.observed_at
  from public.price_observations po
  join public.stores s on s.cnpj = po.store_cnpj
  join public.canonical_products cp on cp.id = po.canonical_product_id
  where po.observed_at >= now() - interval '21 days'
    and (
      s.location is null
      or st_dwithin(
        s.location,
        st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography,
        p_radius_km * 1000.0
      )
    )
    and (
      coalesce(array_length(p_normalized_names, 1), 0) = 0
      or cp.normalized_name = any(p_normalized_names)
    )
  order by po.observed_at desc
  limit 1000;
$$;

-- ============================================================================
-- RPC 2: Ingerir observações anônimas de uma nota fiscal escaneada
-- ============================================================================
create or replace function public.ingest_anonymous_receipt_prices(
  p_store_cnpj text,
  p_store_name text,
  p_source text,
  p_items jsonb
)
returns int
language plpgsql
security definer
as $$
declare
  v_item jsonb;
  v_canonical_id uuid;
  v_inserted int := 0;
  v_clean_cnpj text := regexp_replace(coalesce(p_store_cnpj, ''), '\D', '', 'g');
  v_unit text;
  v_price numeric;
  v_ean text;
begin
  if length(v_clean_cnpj) <> 14 then
    return 0;
  end if;

  insert into public.stores (cnpj, trade_name)
  values (v_clean_cnpj, coalesce(nullif(trim(p_store_name), ''), 'Supermercado'))
  on conflict (cnpj) do update
    set trade_name = excluded.trade_name,
        updated_at = now();

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_unit := case when upper(coalesce(v_item->>'unit', 'UN')) = 'KG' then 'KG' else 'UN' end;
    v_price := coalesce((v_item->>'unit_price')::numeric, 0);
    v_ean := nullif(regexp_replace(coalesce(v_item->>'ean_gtin', ''), '\D', '', 'g'), '');

    if v_price <= 0 or coalesce(trim(v_item->>'normalized_canonical_name'), '') = '' then
      continue;
    end if;

    -- Ignora códigos internos de balança iniciados em '2'
    if v_ean is not null and left(v_ean, 1) = '2' then
      v_ean := null;
    end if;

    -- Localiza ou cria produto canônico
    v_canonical_id := null;
    if v_ean is not null then
      select id into v_canonical_id
      from public.canonical_products
      where ean_gtin = v_ean
      limit 1;
    end if;

    if v_canonical_id is null then
      insert into public.canonical_products (name, normalized_name, unit, ean_gtin)
      values (
        trim(v_item->>'canonical_name'),
        trim(v_item->>'normalized_canonical_name'),
        v_unit,
        v_ean
      )
      on conflict (normalized_name, unit) do update
        set ean_gtin = coalesce(public.canonical_products.ean_gtin, excluded.ean_gtin)
      returning id into v_canonical_id;
    end if;

    -- Registra ou reforça alias do supermercado
    insert into public.global_product_aliases (
      store_cnpj,
      raw_name,
      normalized_raw_name,
      canonical_product_id
    )
    values (
      v_clean_cnpj,
      trim(v_item->>'raw_name'),
      trim(v_item->>'normalized_raw_name'),
      v_canonical_id
    )
    on conflict (store_cnpj, normalized_raw_name) do update
      set confirmations_count = public.global_product_aliases.confirmations_count + 1,
          updated_at = now();

    -- Insere observação anônima de preço
    insert into public.price_observations (
      store_cnpj,
      canonical_product_id,
      unit_price,
      source
    )
    values (
      v_clean_cnpj,
      v_canonical_id,
      v_price,
      case when p_source = 'ocr_photo' then 'ocr_photo' else 'qr_nfce' end
    );

    v_inserted := v_inserted + 1;
  end loop;

  return v_inserted;
end;
$$;
