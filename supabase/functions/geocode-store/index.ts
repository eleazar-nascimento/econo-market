// Supabase Edge Function: /functions/v1/geocode-store
// Geocodifica o endereço oficial da filial do supermercado 1 única vez por CNPJ:
// CNPJ (14 dígitos) -> BrasilAPI (endereço) -> OpenStreetMap Nominatim (lat/lng) -> PostGIS (stores.location)

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

interface GeocodeStoreRequest {
  cnpj?: string;
  storeName?: string;
}

async function nominatimSearch(query: string): Promise<{ lat: number; lng: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(
    query
  )}`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'EconoMarketApp/1.0 (https://github.com/eleazar-nascimento/econo-market)',
      'Accept-Language': 'pt-BR,pt;q=0.9',
    },
  });
  if (!resp.ok) return null;
  const rows = (await resp.json()) as Array<{ lat?: string; lon?: string }>;
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const lat = Number(rows[0].lat);
  const lng = Number(rows[0].lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Variáveis internas do Supabase ausentes.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const body = (await req.json()) as GeocodeStoreRequest;
    const cleanCnpj = String(body.cnpj || '').replace(/\D/g, '');

    if (cleanCnpj.length !== 14) {
      return new Response(
        JSON.stringify({ error: 'CNPJ inválido (deve conter 14 dígitos).' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 1. Verifica se essa filial já possui localização em cache no PostGIS
    const existingResp = await fetch(
      `${supabaseUrl}/rest/v1/stores?cnpj=eq.${cleanCnpj}&select=cnpj,trade_name,address,cep,location`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );

    if (existingResp.ok) {
      const existingRows = (await existingResp.json()) as Array<{
        cnpj: string;
        trade_name?: string;
        address?: string;
        cep?: string;
        location?: string | null;
      }>;
      if (existingRows.length > 0 && existingRows[0].location) {
        return new Response(
          JSON.stringify({
            ok: true,
            cached: true,
            cnpj: cleanCnpj,
            address: existingRows[0].address,
          }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // 2. Consulta endereço oficial da filial na BrasilAPI (gratuito)
    const cnpjResp = await fetch(
      `https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`
    );
    if (!cnpjResp.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          reason: `BrasilAPI retornou HTTP ${cnpjResp.status} para o CNPJ informado.`,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const cnpjData = (await cnpjResp.json()) as {
      razao_social?: string;
      nome_fantasia?: string;
      logradouro?: string;
      numero?: string;
      bairro?: string;
      municipio?: string;
      uf?: string;
      cep?: string;
    };

    const tradeName =
      cnpjData.nome_fantasia?.trim() ||
      body.storeName?.trim() ||
      cnpjData.razao_social?.trim() ||
      'Supermercado';

    const streetPart = [cnpjData.logradouro, cnpjData.numero]
      .filter(Boolean)
      .join(', ');
    const cityState = [cnpjData.municipio, cnpjData.uf]
      .filter(Boolean)
      .join(' - ');
    const fullAddress = [streetPart, cnpjData.bairro, cityState]
      .filter(Boolean)
      .join(', ');
    const cleanCep = String(cnpjData.cep || '').replace(/\D/g, '');

    // 3. Converte endereço em coordenadas (lat, lng) via OpenStreetMap Nominatim (com fallbacks progressivos)
    let coords =
      (streetPart && cityState
        ? await nominatimSearch(`${streetPart}, ${cityState}, Brasil`)
        : null) ||
      (cleanCep.length === 8
        ? await nominatimSearch(`${cleanCep}, ${cityState || 'Brasil'}`)
        : null) ||
      (cityState ? await nominatimSearch(`${cityState}, Brasil`) : null);

    if (!coords) {
      return new Response(
        JSON.stringify({
          ok: false,
          cnpj: cleanCnpj,
          address: fullAddress,
          reason: 'Não foi possível geocodificar o endereço desta filial.',
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 4. Salva permanentemente no PostGIS via RPC set_store_geolocation
    const saveResp = await fetch(
      `${supabaseUrl}/rest/v1/rpc/set_store_geolocation`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({
          p_cnpj: cleanCnpj,
          p_trade_name: tradeName,
          p_address: fullAddress,
          p_cep: cleanCep,
          p_lat: coords.lat,
          p_lng: coords.lng,
        }),
      }
    );

    if (!saveResp.ok) {
      const errTxt = await saveResp.text();
      return new Response(
        JSON.stringify({
          ok: false,
          error: `Falha ao salvar coordenada no PostGIS: ${errTxt.slice(0, 160)}`,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        cached: false,
        cnpj: cleanCnpj,
        tradeName,
        address: fullAddress,
        cep: cleanCep,
        latitude: coords.lat,
        longitude: coords.lng,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Erro interno no geocode-store',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
