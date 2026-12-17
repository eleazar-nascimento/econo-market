import type { ShoppingItemUI } from '../components/ShoppingListItemCard';
import type { HistoricalPurchase } from '../store/shoppingStore';
import {
  type ProductAliasRecord,
  normalizePdvDescription,
  resolveCanonicalProduct,
} from './productNormalizer.ts';

export interface StorePriceObservation {
  storeKey: string;
  storeName: string;
  storeCnpj?: string;
  distanceKm?: number;
  productName: string;
  normalizedProduct: string;
  unit: string;
  unitPrice: number;
  observedAt: string; // ISO ou DD/MM/YYYY
  source: 'local_history' | 'supabase_community';
}

export interface StoreItemQuote {
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  lineTotal: number;
  isConfirmed: boolean; // true = visto naquele mercado | false = estimado pela mediana
  observedAt?: string;
}

export interface StoreBasketRanking {
  storeKey: string;
  storeName: string;
  storeCnpj?: string;
  distanceKm?: number;
  estimatedBasketTotal: number;
  savingsVsCurrentList: number; // positivo = economiza em relação à lista atual
  savingsVsHighestStore: number;
  confirmedItemsCount: number;
  totalItemsCount: number;
  coveragePercent: number;
  confidenceLevel: 'alta' | 'media' | 'parcial';
  freshnessLabel: string;
  source: 'local_history' | 'supabase_community';
  itemQuotes: StoreItemQuote[];
}

export interface SplitPurchaseSuggestion {
  storeAName: string;
  storeBName: string;
  storeAItemsCount: number;
  storeBItemsCount: number;
  combinedTotal: number;
  extraSavingsOverBestSingle: number;
}

export interface BasketRadarResult {
  mode: 'personal_radar' | 'community_supabase';
  currentListTotal: number;
  radiusKm: number;
  rankings: StoreBasketRanking[];
  splitSuggestion: SplitPurchaseSuggestion | null;
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && url.startsWith('http') && key && key.length > 20);
}

/**
 * Calcula a mediana de um array numérico (protege contra promoções relâmpago e erros de OCR).
 */
export function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

/**
 * Remove outliers extremos (> ±60% fora da mediana) quando há 3+ observações.
 */
export function filterPriceOutliers(prices: number[]): number[] {
  if (prices.length < 3) return prices;
  const med = computeMedian(prices);
  if (med <= 0) return prices;
  const filtered = prices.filter(
    (p) => p >= med * 0.4 && p <= med * 1.6
  );
  return filtered.length > 0 ? filtered : prices;
}

function parseDateSafe(dateStr: string): Date | null {
  if (!dateStr) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const br = dateStr.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) {
    const d = new Date(`${br[3]}-${br[2]}-${br[1]}T12:00:00Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function computeFreshnessLabel(
  latestDateStr: string | undefined,
  source: 'local_history' | 'supabase_community'
): string {
  if (!latestDateStr) {
    return source === 'local_history' ? 'Histórico pessoal' : 'Dados recentes';
  }
  const parsed = parseDateSafe(latestDateStr);
  if (!parsed) return 'Histórico recente';

  const diffDays = Math.max(
    0,
    Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24))
  );

  if (diffDays === 0) return 'Visto hoje';
  if (diffDays <= 2) return 'Últimas 48h';
  if (diffDays <= 7) return `Há ${diffDays} dias`;
  if (diffDays <= 21) return `Há ${diffDays} dias`;
  return source === 'local_history' ? 'Seu histórico' : `Há ${diffDays} dias`;
}

/**
 * Converte o histórico local de compras (NFC-e / OCR) em observações de preço por loja
 * para alimentar o Nível 1 (Radar Pessoal) 100% offline.
 */
export function buildObservationsFromLocalPurchases(
  purchases: HistoricalPurchase[],
  aliases: ProductAliasRecord[] = []
): StorePriceObservation[] {
  const observations: StorePriceObservation[] = [];

  for (const purchase of purchases) {
    const storeKey = purchase.storeName.trim().toLowerCase();
    for (const item of purchase.items) {
      if (item.unitPrice <= 0) continue;

      const aliasResolution = resolveCanonicalProduct(
        {
          rawName: item.name,
          unit: item.unit,
          barcode: item.barcode,
          storeName: purchase.storeName,
        },
        [],
        aliases
      );

      const effectiveName = aliasResolution.matched
        ? aliasResolution.canonicalName
        : item.name;

      observations.push({
        storeKey,
        storeName: purchase.storeName,
        productName: effectiveName,
        normalizedProduct: normalizePdvDescription(effectiveName),
        unit: item.unit.toUpperCase(),
        unitPrice: item.unitPrice,
        observedAt: purchase.date,
        source: 'local_history',
      });
    }
  }

  return observations;
}

/**
 * Motor principal do "Onde minha lista sai mais barata hoje?".
 * - Usa mediana + filtro de outliers;
 * - Preenche itens faltantes com a mediana regional/lista para comparação justa;
 * - Calcula selo de cobertura (alta / média / parcial) e sugestão de Compra Dividida.
 */
export function simulateBasketAcrossStores(
  listItems: ShoppingItemUI[],
  observations: StorePriceObservation[],
  options?: {
    radiusKm?: number;
    mode?: 'personal_radar' | 'community_supabase';
    aliases?: ProductAliasRecord[];
  }
): BasketRadarResult {
  const radiusKm = options?.radiusKm ?? 5;
  const mode = options?.mode ?? 'personal_radar';
  const aliases = options?.aliases ?? [];

  const currentListTotal = Math.round(
    listItems.reduce((acc, i) => acc + i.quantity * i.price, 0) * 100
  ) / 100;

  if (listItems.length === 0 || observations.length === 0) {
    return {
      mode,
      currentListTotal,
      radiusKm,
      rankings: [],
      splitSuggestion: null,
    };
  }

  // Agrupa observações por loja
  const storesMap = new Map<
    string,
    {
      storeName: string;
      storeCnpj?: string;
      distanceKm?: number;
      source: 'local_history' | 'supabase_community';
      obs: StorePriceObservation[];
    }
  >();

  for (const obs of observations) {
    const existing = storesMap.get(obs.storeKey);
    if (existing) {
      existing.obs.push(obs);
    } else {
      storesMap.set(obs.storeKey, {
        storeName: obs.storeName,
        storeCnpj: obs.storeCnpj,
        distanceKm: obs.distanceKm,
        source: obs.source,
        obs: [obs],
      });
    }
  }

  // Calcula mediana regional por item da lista (para estimativa justa de itens faltantes)
  const regionalMedianByItemId = new Map<string, number>();

  for (const item of listItems) {
    const itemNorm = normalizePdvDescription(item.name);
    const matchingPrices: number[] = [];

    for (const obs of observations) {
      if (obs.unit.toUpperCase() !== item.unit.toUpperCase()) continue;
      if (obs.normalizedProduct === itemNorm) {
        matchingPrices.push(obs.unitPrice);
      }
    }

    if (matchingPrices.length > 0) {
      const cleaned = filterPriceOutliers(matchingPrices);
      regionalMedianByItemId.set(item.id, computeMedian(cleaned));
    } else {
      regionalMedianByItemId.set(item.id, item.price);
    }
  }

  // Monta cotação completa da cesta para cada loja
  const rawRankings: StoreBasketRanking[] = [];

  for (const [storeKey, storeData] of storesMap.entries()) {
    // Constrói catálogo da loja para resolver também matches aproximados
    const storeCatalog = storeData.obs.map((o) => ({
      name: o.productName,
      unit: o.unit,
      lastPrice: o.unitPrice,
    }));

    const itemQuotes: StoreItemQuote[] = [];
    let confirmedItemsCount = 0;
    let latestObservedStr: string | undefined;
    let latestObservedTs = 0;

    for (const item of listItems) {
      const itemNorm = normalizePdvDescription(item.name);
      const exactStoreObs = storeData.obs.filter(
        (o) =>
          o.unit.toUpperCase() === item.unit.toUpperCase() &&
          o.normalizedProduct === itemNorm
      );

      let matchedObs = exactStoreObs;

      if (matchedObs.length === 0) {
        const fuzzy = resolveCanonicalProduct(
          {
            rawName: item.name,
            unit: item.unit,
            storeName: storeData.storeName,
            storeCnpj: storeData.storeCnpj,
          },
          storeCatalog,
          aliases
        );
        if (fuzzy.matched && fuzzy.matchedEntry) {
          const targetNorm = normalizePdvDescription(fuzzy.matchedEntry.name);
          matchedObs = storeData.obs.filter(
            (o) =>
              o.unit.toUpperCase() === item.unit.toUpperCase() &&
              o.normalizedProduct === targetNorm
          );
        }
      }

      if (matchedObs.length > 0) {
        confirmedItemsCount += 1;
        const cleaned = filterPriceOutliers(matchedObs.map((m) => m.unitPrice));
        const unitPrice = Math.round(computeMedian(cleaned) * 100) / 100;

        for (const m of matchedObs) {
          const d = parseDateSafe(m.observedAt);
          if (d && d.getTime() > latestObservedTs) {
            latestObservedTs = d.getTime();
            latestObservedStr = m.observedAt;
          }
        }

        itemQuotes.push({
          itemId: item.id,
          itemName: item.name,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice,
          lineTotal: Math.round(unitPrice * item.quantity * 100) / 100,
          isConfirmed: true,
          observedAt: matchedObs[0].observedAt,
        });
      } else {
        const fallbackPrice =
          regionalMedianByItemId.get(item.id) ?? item.price;
        itemQuotes.push({
          itemId: item.id,
          itemName: item.name,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: fallbackPrice,
          lineTotal: Math.round(fallbackPrice * item.quantity * 100) / 100,
          isConfirmed: false,
        });
      }
    }

    // Só inclui lojas que tenham pelo menos 1 item da lista confirmado
    if (confirmedItemsCount === 0) continue;

    const estimatedBasketTotal =
      Math.round(
        itemQuotes.reduce((acc, q) => acc + q.lineTotal, 0) * 100
      ) / 100;
    const coveragePercent = Math.round(
      (confirmedItemsCount / listItems.length) * 100
    );
    const confidenceLevel: 'alta' | 'media' | 'parcial' =
      coveragePercent >= 75
        ? 'alta'
        : coveragePercent >= 45
        ? 'media'
        : 'parcial';

    rawRankings.push({
      storeKey,
      storeName: storeData.storeName,
      storeCnpj: storeData.storeCnpj,
      distanceKm: storeData.distanceKm,
      estimatedBasketTotal,
      savingsVsCurrentList:
        Math.round((currentListTotal - estimatedBasketTotal) * 100) / 100,
      savingsVsHighestStore: 0,
      confirmedItemsCount,
      totalItemsCount: listItems.length,
      coveragePercent,
      confidenceLevel,
      freshnessLabel: computeFreshnessLabel(
        latestObservedStr,
        storeData.source
      ),
      source: storeData.source,
      itemQuotes,
    });
  }

  // Ordena priorizando menor total estimado (com leve desempate para maior cobertura)
  const rankings = rawRankings.sort((a, b) => {
    if (Math.abs(a.estimatedBasketTotal - b.estimatedBasketTotal) < 0.5) {
      return b.coveragePercent - a.coveragePercent;
    }
    return a.estimatedBasketTotal - b.estimatedBasketTotal;
  });

  if (rankings.length > 0) {
    const highestTotal = Math.max(
      ...rankings.map((r) => r.estimatedBasketTotal)
    );
    for (const r of rankings) {
      r.savingsVsHighestStore =
        Math.round((highestTotal - r.estimatedBasketTotal) * 100) / 100;
    }
  }

  // Calcula sugestão de "Compra Dividida" entre os 2 melhores mercados (se economizar >= R$ 10)
  let splitSuggestion: SplitPurchaseSuggestion | null = null;
  if (rankings.length >= 2) {
    const bestA = rankings[0];
    const bestB = rankings[1];
    let combinedTotal = 0;
    let countA = 0;
    let countB = 0;

    for (let i = 0; i < listItems.length; i++) {
      const qA = bestA.itemQuotes[i];
      const qB = bestB.itemQuotes[i];
      if (!qA || !qB) continue;

      if (qB.lineTotal < qA.lineTotal && qB.isConfirmed) {
        combinedTotal += qB.lineTotal;
        countB += 1;
      } else {
        combinedTotal += qA.lineTotal;
        countA += 1;
      }
    }

    combinedTotal = Math.round(combinedTotal * 100) / 100;
    const extraSavings =
      Math.round((bestA.estimatedBasketTotal - combinedTotal) * 100) / 100;

    if (extraSavings >= 5 && countA > 0 && countB > 0) {
      splitSuggestion = {
        storeAName: bestA.storeName,
        storeBName: bestB.storeName,
        storeAItemsCount: countA,
        storeBItemsCount: countB,
        combinedTotal,
        extraSavingsOverBestSingle: extraSavings,
      };
    }
  }

  return {
    mode,
    currentListTotal,
    radiusKm,
    rankings,
    splitSuggestion,
  };
}

/**
 * Consulta a RPC `simulate_basket_nearby` no projeto Supabase do usuário (quando configurado no .env).
 * Caso ainda não esteja configurado ou sem internet, retorna null para fallback 100% offline.
 */
export async function fetchNearbyObservationsFromSupabase(params: {
  latitude: number;
  longitude: number;
  radiusKm: number;
  items: ShoppingItemUI[];
}): Promise<StorePriceObservation[] | null> {
  if (!isSupabaseConfigured()) return null;

  const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!.replace(/\/$/, '');
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: anonKey,
  };
  if (anonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${anonKey}`;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const resp = await fetch(
      `${baseUrl}/rest/v1/rpc/get_nearby_price_observations`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          p_lat: params.latitude,
          p_lng: params.longitude,
          p_radius_km: params.radiusKm,
          p_normalized_names: params.items.map((i) =>
            normalizePdvDescription(i.name)
          ),
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeout);

    if (!resp.ok) return null;
    const rows = (await resp.json()) as any[];
    if (!Array.isArray(rows) || rows.length === 0) return null;

    return rows.map((r) => ({
      storeKey: String(r.store_cnpj || r.store_name).toLowerCase(),
      storeName: String(r.store_name || 'Supermercado'),
      storeCnpj: r.store_cnpj ? String(r.store_cnpj) : undefined,
      distanceKm:
        typeof r.distance_km === 'number'
          ? Math.round(r.distance_km * 10) / 10
          : undefined,
      productName: String(r.canonical_name || r.raw_name || ''),
      normalizedProduct: normalizePdvDescription(
        String(r.canonical_name || r.raw_name || '')
      ),
      unit: String(r.unit || 'UN').toUpperCase(),
      unitPrice: Number(r.unit_price) || 0,
      observedAt: String(r.observed_at || new Date().toISOString()),
      source: 'supabase_community',
    }));
  } catch {
    return null;
  }
}

/**
 * Publica de forma anônima (sem CPF/dados pessoais) as observações de preço de uma nota fiscal
 * no Supabase para alimentar o Radar Coletivo da região.
 */
export async function publishAnonymousReceiptToSupabase(payload: {
  storeCnpj?: string;
  storeName: string;
  origin: 'qr_nfce' | 'ocr_photo';
  items: {
    rawName: string;
    canonicalName: string;
    unit: string;
    unitPrice: number;
    barcode?: string;
  }[];
}): Promise<boolean> {
  if (!isSupabaseConfigured() || !payload.storeCnpj) return false;

  const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!.replace(/\/$/, '');
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: anonKey,
  };
  if (anonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${anonKey}`;
  }

  try {
    const resp = await fetch(
      `${baseUrl}/rest/v1/rpc/ingest_anonymous_receipt_prices`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          p_store_cnpj: payload.storeCnpj.replace(/\D/g, ''),
          p_store_name: payload.storeName,
          p_source: payload.origin,
          p_items: payload.items.map((i) => ({
            raw_name: i.rawName,
            normalized_raw_name: normalizePdvDescription(i.rawName),
            canonical_name: i.canonicalName,
            normalized_canonical_name: normalizePdvDescription(i.canonicalName),
            unit: i.unit.toUpperCase() === 'KG' ? 'KG' : 'UN',
            unit_price: i.unitPrice,
            ean_gtin: i.barcode && !i.barcode.startsWith('2') ? i.barcode : null,
          })),
        }),
      }
    );

    if (resp.ok) {
      // Dispara em segundo plano a geocodificação da filial pelo CNPJ (1x por loja)
      void triggerStoreGeocodeInSupabase(payload.storeCnpj, payload.storeName);
    }

    return resp.ok;
  } catch {
    return false;
  }
}

/**
 * Aciona a Edge Function `geocode-store` no Supabase para resolver o endereço e
 * coordenada PostGIS de um CNPJ recém-escaneado (cache permanente de 1x por loja).
 */
export async function triggerStoreGeocodeInSupabase(
  storeCnpj: string,
  storeName?: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const cleanCnpj = storeCnpj.replace(/\D/g, '');
  if (cleanCnpj.length !== 14) return false;

  const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!.replace(/\/$/, '');
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

  try {
    const resp = await fetch(`${baseUrl}/functions/v1/geocode-store`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
      },
      body: JSON.stringify({
        cnpj: cleanCnpj,
        storeName,
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}
