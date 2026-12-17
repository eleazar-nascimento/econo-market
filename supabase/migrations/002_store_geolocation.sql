-- ============================================================================
-- EconoMarket — RPC para atualizar coordenada PostGIS da loja (1x por CNPJ)
-- ============================================================================

create or replace function public.set_store_geolocation(
  p_cnpj text,
  p_trade_name text default null,
  p_address text default null,
  p_cep text default null,
  p_lat double precision default null,
  p_lng double precision default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_cnpj text := regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g');
begin
  if length(v_clean_cnpj) <> 14 or p_lat is null or p_lng is null then
    return false;
  end if;

  insert into public.stores (cnpj, trade_name, address, cep, location)
  values (
    v_clean_cnpj,
    coalesce(nullif(trim(p_trade_name), ''), 'Supermercado'),
    nullif(trim(coalesce(p_address, '')), ''),
    nullif(regexp_replace(coalesce(p_cep, ''), '\D', '', 'g'), ''),
    st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography
  )
  on conflict (cnpj) do update
    set trade_name = coalesce(nullif(trim(p_trade_name), ''), public.stores.trade_name),
        address = coalesce(nullif(trim(coalesce(p_address, '')), ''), public.stores.address),
        cep = coalesce(nullif(regexp_replace(coalesce(p_cep, ''), '\D', '', 'g'), ''), public.stores.cep),
        location = st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography,
        updated_at = now();

  return true;
end;
$$;

grant execute on function public.set_store_geolocation(text, text, text, text, double precision, double precision) to service_role, anon, authenticated;
