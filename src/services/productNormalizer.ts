/**
 * Motor Offline-First de Normalização de Descrições de Cupom Fiscal (PDV)
 * e Resolução de Produtos Canônicos + Aliases entre Supermercados.
 */

export interface ProductAliasRecord {
  id: string;
  canonicalName: string;
  rawName: string;
  normalizedRawName: string;
  storeName?: string;
  storeCnpj?: string;
  unit: string;
  confidence: number;
  createdAt: number;
}

export interface CanonicalCatalogEntry {
  name: string;
  unit: string;
  barcode?: string;
  lastPrice?: number;
  category?: string;
}

export interface CanonicalMatchResult {
  matched: boolean;
  canonicalName: string;
  confidence: number;
  matchType: 'ean' | 'alias' | 'normalized_exact' | 'fuzzy_high' | 'fuzzy_suggest' | 'none';
  needsConfirmation: boolean;
  matchedEntry?: CanonicalCatalogEntry;
}

/**
 * Dicionário de abreviações clássicas de PDV / Cupom Fiscal brasileiro.
 */
const PDV_ABBREVIATIONS: Record<string, string> = {
  arr: 'arroz',
  feij: 'feijao',
  car: 'carioca',
  tp1: 'tipo1',
  t1: 'tipo1',
  tp: 'tipo',
  bov: 'bovina',
  bovin: 'bovina',
  moid: 'moida',
  moido: 'moida',
  resf: 'resfriada',
  cong: 'congelada',
  frg: 'frango',
  pto: 'peito',
  int: 'integral',
  desn: 'desnatado',
  semi: 'semidesnatado',
  lt: 'leite',
  leit: 'leite',
  det: 'detergente',
  liq: 'liquido',
  sab: 'sabao',
  acuc: 'acucar',
  ref: 'refinado',
  ol: 'oleo',
  azt: 'azeite',
  ext: 'extra',
  virg: 'virgem',
  caf: 'cafe',
  torr: 'torrado',
  mant: 'manteiga',
  mac: 'macarrao',
  espag: 'espaguete',
  pap: 'papel',
  hig: 'higienico',
  pct: 'pacote',
  cx: 'caixa',
  bdj: 'bandeja',
  kg: '',
  un: '',
  und: '',
  benef: '',
  esp: '',
  '1a': '',
  '2a': '',
};

const STOPWORDS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'com',
  'em',
  'para',
  'por',
  'no',
  'na',
  'e',
  'a',
  'o',
]);

/**
 * Verifica se o código de barras é um EAN/GTIN global válido (industrializados).
 * Regra crítica: códigos iniciados em "2" são etiquetas internas de balança
 * (açougue, padaria, hortifruti) e mudam de supermercado para supermercado.
 */
export function isGlobalEan(barcode?: string): boolean {
  if (!barcode) return false;
  const digits = barcode.replace(/\D/g, '');
  if (digits.length !== 8 && digits.length !== 12 && digits.length !== 13 && digits.length !== 14) {
    return false;
  }
  // Prefixo '2' em EAN-13 é reservado GS1 para uso interno/balança de loja
  if (digits.startsWith('2')) {
    return false;
  }
  // Evita códigos zerados ou placeholders
  if (/^0+$/.test(digits)) {
    return false;
  }
  return true;
}

/**
 * Normaliza o texto cru de um cupom fiscal expandindo abreviações de PDV.
 * Ex: "CARNE BOV MOIDA 1A RESF KG" -> "carne bovina moida resfriada"
 */
export function normalizePdvDescription(rawName: string): string {
  const withoutAccents = rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  // Separa números colados em palavras apenas quando útil, preservando medidas (5kg, 1l, 500g, 500ml)
  const cleaned = withoutAccents
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\btipo\s+1\b/g, 'tipo1')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const tokens = cleaned
    .split(' ')
    .map((tok) => {
      if (Object.prototype.hasOwnProperty.call(PDV_ABBREVIATIONS, tok)) {
        return PDV_ABBREVIATIONS[tok];
      }
      return tok;
    })
    .filter((tok) => tok.length > 0 && !STOPWORDS.has(tok));

  // Remove tokens duplicados preservando ordem
  const uniqueTokens: string[] = [];
  for (const t of tokens) {
    if (!uniqueTokens.includes(t)) {
      uniqueTokens.push(t);
    }
  }

  return uniqueTokens.join(' ');
}

/**
 * Extrai tokens relevantes para comparação semântica local.
 */
function tokenize(normalized: string): string[] {
  return normalized
    .split(' ')
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

/**
 * Calcula similaridade entre duas descrições normalizadas (0 a 1),
 * combinando Jaccard + correspondência por prefixo (útil para abreviações cortadas no PDV).
 */
export function computeTokenSimilarity(normA: string, normB: string): number {
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const tokensA = tokenize(normA);
  const tokensB = tokenize(normB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  let matchedScore = 0;
  const usedB = new Set<number>();

  for (const a of tokensA) {
    let bestLocal = 0;
    let bestIdx = -1;

    for (let j = 0; j < tokensB.length; j++) {
      if (usedB.has(j)) continue;
      const b = tokensB[j];

      if (a === b) {
        bestLocal = 1;
        bestIdx = j;
        break;
      }

      // Correspondência por prefixo (ex: "piracanj" vs "piracanjuba", "deterg" vs "detergente")
      const minLen = Math.min(a.length, b.length);
      if (minLen >= 4 && (a.startsWith(b) || b.startsWith(a))) {
        const ratio = minLen / Math.max(a.length, b.length);
        const prefixScore = 0.75 + 0.2 * ratio;
        if (prefixScore > bestLocal) {
          bestLocal = prefixScore;
          bestIdx = j;
        }
      }
    }

    if (bestIdx !== -1 && bestLocal > 0) {
      usedB.add(bestIdx);
      matchedScore += bestLocal;
    }
  }

  const unionSize = tokensA.length + tokensB.length - matchedScore;
  if (unionSize <= 0) return 0;

  // Coeficiente híbrido (Jaccard + cobertura do menor conjunto)
  const jaccard = matchedScore / unionSize;
  const containment = matchedScore / Math.min(tokensA.length, tokensB.length);
  return Math.round((jaccard * 0.65 + containment * 0.35) * 100) / 100;
}

/**
 * Resolve o produto canônico para um item recém-escaneado em 4 camadas:
 * 1. EAN-13 global válido (ignora balança prefixo 2)
 * 2. Tabela local de aliases confirmados (por loja ou global)
 * 3. Match exato pós-normalização PDV
 * 4. Similaridade de tokens na mesma unidade base (auto-match >= 0.78 | sugestão >= 0.48)
 */
export function resolveCanonicalProduct(
  input: {
    rawName: string;
    unit?: string;
    barcode?: string;
    storeName?: string;
    storeCnpj?: string;
  },
  catalog: CanonicalCatalogEntry[],
  aliases: ProductAliasRecord[] = []
): CanonicalMatchResult {
  const inputUnit = (input.unit || 'UN').toUpperCase();
  const normalizedInput = normalizePdvDescription(input.rawName);

  // Camada 1: EAN global válido
  if (isGlobalEan(input.barcode)) {
    const cleanEan = input.barcode!.replace(/\D/g, '');
    const eanMatch = catalog.find(
      (entry) =>
        isGlobalEan(entry.barcode) &&
        entry.barcode!.replace(/\D/g, '') === cleanEan
    );
    if (eanMatch) {
      return {
        matched: true,
        canonicalName: eanMatch.name,
        confidence: 1,
        matchType: 'ean',
        needsConfirmation: false,
        matchedEntry: eanMatch,
      };
    }
  }

  // Camada 2: Alias previamente salvo (prioriza mesma loja/CNPJ, depois global)
  const storeNorm = input.storeName?.toLowerCase().trim();
  const aliasMatch =
    aliases.find(
      (a) =>
        a.normalizedRawName === normalizedInput &&
        ((input.storeCnpj && a.storeCnpj === input.storeCnpj) ||
          (storeNorm && a.storeName?.toLowerCase().trim() === storeNorm))
    ) ||
    aliases.find(
      (a) =>
        a.normalizedRawName === normalizedInput &&
        a.unit.toUpperCase() === inputUnit
    );

  if (aliasMatch) {
    const linkedCatalog = catalog.find(
      (c) =>
        normalizePdvDescription(c.name) ===
        normalizePdvDescription(aliasMatch.canonicalName)
    );
    return {
      matched: true,
      canonicalName: aliasMatch.canonicalName,
      confidence: aliasMatch.confidence,
      matchType: 'alias',
      needsConfirmation: false,
      matchedEntry: linkedCatalog,
    };
  }

  // Camada 3: Match exato após normalização de abreviações de PDV
  const exactNormMatch = catalog.find(
    (entry) =>
      normalizePdvDescription(entry.name) === normalizedInput &&
      entry.unit.toUpperCase() === inputUnit
  );
  if (exactNormMatch) {
    return {
      matched: true,
      canonicalName: exactNormMatch.name,
      confidence: 0.98,
      matchType: 'normalized_exact',
      needsConfirmation: false,
      matchedEntry: exactNormMatch,
    };
  }

  // Camada 4: Similaridade semântica local (restrita à mesma unidade KG vs UN)
  let bestEntry: CanonicalCatalogEntry | undefined;
  let bestScore = 0;

  for (const entry of catalog) {
    if (entry.unit.toUpperCase() !== inputUnit) continue;
    const entryNorm = normalizePdvDescription(entry.name);
    const score = computeTokenSimilarity(normalizedInput, entryNorm);
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore >= 0.78) {
    return {
      matched: true,
      canonicalName: bestEntry.name,
      confidence: bestScore,
      matchType: 'fuzzy_high',
      needsConfirmation: false,
      matchedEntry: bestEntry,
    };
  }

  if (bestEntry && bestScore >= 0.48) {
    return {
      matched: false,
      canonicalName: bestEntry.name,
      confidence: bestScore,
      matchType: 'fuzzy_suggest',
      needsConfirmation: true,
      matchedEntry: bestEntry,
    };
  }

  return {
    matched: false,
    canonicalName: input.rawName.trim(),
    confidence: 0,
    matchType: 'none',
    needsConfirmation: false,
  };
}
