export interface ScannedInvoiceItem {
  id: string;
  name: string;
  barcode?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  previousPrice?: number;
}

export interface NfceKeyMetadata {
  accessKey: string;
  ufCode: string;
  ufSigla: string;
  yearMonth: string;
  cnpj: string;
  cnpjFormatted: string;
  model: string;
  modelLabel: 'NFC-e' | 'CF-e SAT' | 'NF-e' | 'Cupom Fiscal';
  series: string;
  invoiceNumber: string;
}

export interface ScannedInvoiceResult {
  storeName: string;
  date: string;
  totalAmount: number;
  targetMonthId?: string;
  accessKey?: string;
  rawQrData?: string;
  ufSigla?: string;
  cnpjFormatted?: string;
  origin: 'qr_nfce' | 'ocr_photo';
  isSimulated?: boolean;
  requiresPhotoFallback?: boolean;
  requiresCaptchaResolution?: boolean;
  sefazUrl?: string;
  fallbackReason?: string;
  items: ScannedInvoiceItem[];
}

export interface QrValidationResult {
  valid: boolean;
  kind: 'nfce_url' | 'sat_pipe' | 'access_key_only' | 'invalid';
  reason?: string;
  accessKey?: string;
  satTotal?: number;
  satDate?: string;
}

const IBGE_UF_MAP: Record<string, string> = {
  '11': 'RO',
  '12': 'AC',
  '13': 'AM',
  '14': 'RR',
  '15': 'PA',
  '16': 'AP',
  '17': 'TO',
  '21': 'MA',
  '22': 'PI',
  '23': 'CE',
  '24': 'RN',
  '25': 'PB',
  '26': 'PE',
  '27': 'AL',
  '28': 'SE',
  '29': 'BA',
  '31': 'MG',
  '32': 'ES',
  '33': 'RJ',
  '35': 'SP',
  '41': 'PR',
  '42': 'SC',
  '43': 'RS',
  '50': 'MS',
  '51': 'MT',
  '52': 'GO',
  '53': 'DF',
};

export const DEMO_SAMPLE_KEY = '35261012345678000190650010000001231000001234';

/**
 * Decodifica os 44 dígitos da Chave de Acesso da NFC-e / NF-e / SAT (padrão SEFAZ)
 */
export function decodeNfceAccessKey(accessKey: string): NfceKeyMetadata | null {
  const clean = accessKey.replace(/\D/g, '');
  if (clean.length !== 44) {
    return null;
  }

  const ufCode = clean.slice(0, 2);
  const ufSigla = IBGE_UF_MAP[ufCode];
  if (!ufSigla) {
    return null;
  }

  const year = `20${clean.slice(2, 4)}`;
  const month = clean.slice(4, 6);
  const cnpj = clean.slice(6, 20);
  const cnpjFormatted = cnpj.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    '$1.$2.$3/$4-$5'
  );
  const model = clean.slice(20, 22);
  const modelLabel =
    model === '65'
      ? 'NFC-e'
      : model === '59'
      ? 'CF-e SAT'
      : model === '55'
      ? 'NF-e'
      : 'Cupom Fiscal';
  const series = String(Number(clean.slice(22, 25)));
  const invoiceNumber = String(Number(clean.slice(25, 34)));

  return {
    accessKey: clean,
    ufCode,
    ufSigla,
    yearMonth: `${month}/${year}`,
    cnpj,
    cnpjFormatted,
    model,
    modelLabel,
    series,
    invoiceNumber,
  };
}

/**
 * Valida se o código lido pela câmera é realmente um QR Code fiscal (NFC-e ou SAT)
 * e rejeita códigos aleatórios (EAN-13 de produto, QR Code Pix, URLs comuns).
 */
export function validateReceiptQrCode(rawData: string): QrValidationResult {
  const trimmed = (rawData || '').trim();
  if (!trimmed || trimmed.length < 20) {
    return {
      valid: false,
      kind: 'invalid',
      reason: 'Código muito curto (não é um QR Code de nota fiscal).',
    };
  }

  if (
    trimmed.startsWith('000201') ||
    trimmed.toLowerCase().includes('br.gov.bcb.pix')
  ) {
    return {
      valid: false,
      kind: 'invalid',
      reason: 'Este é um QR Code de pagamento Pix, não o QR Code da NFC-e.',
    };
  }

  const keyMatch = trimmed.match(/[0-9]{44}/);
  const accessKey = keyMatch ? keyMatch[0] : undefined;
  const keyMeta = accessKey ? decodeNfceAccessKey(accessKey) : null;

  const looksLikeSefazUrl =
    /^(https?:\/\/|www\.)/i.test(trimmed) &&
    (Boolean(keyMeta) ||
      /nfce|nfe|sefaz|fazenda|qrcode|chNFe|dec\.fazenda|portalsped/i.test(
        trimmed
      ));

  if (looksLikeSefazUrl) {
    return {
      valid: true,
      kind: 'nfce_url',
      accessKey: keyMeta?.accessKey,
    };
  }

  if (keyMeta && trimmed.includes('|') && !/^https?:\/\//i.test(trimmed)) {
    const parts = trimmed.split('|');
    const rawDate = parts[1] || '';
    const rawTotal = parts[2] || '';
    const parsedTotal = parseFloat(rawTotal.replace(',', '.'));
    let formattedDate = new Date().toISOString().split('T')[0];

    if (/^\d{8,14}$/.test(rawDate)) {
      formattedDate = `${rawDate.slice(0, 4)}-${rawDate.slice(
        4,
        6
      )}-${rawDate.slice(6, 8)}`;
    }

    return {
      valid: true,
      kind: 'sat_pipe',
      accessKey: keyMeta.accessKey,
      satTotal: Number.isFinite(parsedTotal) ? parsedTotal : undefined,
      satDate: formattedDate,
    };
  }

  if (keyMeta) {
    return {
      valid: true,
      kind: 'access_key_only',
      accessKey: keyMeta.accessKey,
    };
  }

  return {
    valid: false,
    kind: 'invalid',
    reason:
      'QR Code não reconhecido como Nota Fiscal (NFC-e / SAT). Aponte para o QR Code impresso no final do cupom.',
  };
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/\s+/g, ' ')
    .trim();
}

function parseBrDecimal(raw?: string, fallback = 0): number {
  if (!raw) return fallback;
  const cleaned = decodeHtmlEntities(raw.replace(/<[^>]+>/g, ''))
    .replace(/[^\d,.-]/g, '')
    .trim();
  if (!cleaned) return fallback;

  if (cleaned.includes(',')) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    const num = parseFloat(normalized);
    return Number.isFinite(num) ? num : fallback;
  }

  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * Extrai produtos e estabelecimento a partir do texto puro do DANFE NFC-e
 * (funciona tanto em HTML jQuery Mobile da SEFAZ sem tags <tr> quanto em textos copiados pós-CAPTCHA!)
 */
export function parseSefazPlainText(rawText: string): {
  storeName?: string;
  date?: string;
  totalAmount?: number;
  accessKey?: string;
  items: ScannedInvoiceItem[];
} {
  const textWithNewlines = rawText
    .replace(/<script[\s\S]*?<\/script>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '\n')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  const items: ScannedInvoiceItem[] = [];
  let idx = 1;

  // Extrai chave de 44 dígitos (contínua ou em 11 blocos de 4 dígitos)
  const groupedKeyMatch = textWithNewlines.match(/(?:\d{4}[\s.-]+){10}\d{4}/);
  const directKeyMatch = textWithNewlines.replace(/\D/g, ' ').match(/\b\d{44}\b/);
  const accessKey = groupedKeyMatch
    ? groupedKeyMatch[0].replace(/\D/g, '')
    : directKeyMatch
    ? directKeyMatch[0]
    : undefined;

  // Extrai data de emissão DD/MM/AAAA -> AAAA-MM-DD
  const dateMatch = textWithNewlines.match(/\b(\d{2})\/(\d{2})\/(20\d{2})\b/);
  const date = dateMatch
    ? `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`
    : undefined;

  // Extrai possível nome da loja (primeira linha válida acima de CNPJ:)
  let storeName: string | undefined;
  const lines = textWithNewlines
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0);

  const cnpjLineIdx = lines.findIndex((l) => /CNPJ\s*:/i.test(l));
  if (cnpjLineIdx > 0) {
    // Prefere a primeira linha do cabeçalho (razão social no topo da nota) se não for título genérico
    for (let i = 0; i < cnpjLineIdx; i++) {
      const candidate = lines[i];
      if (
        candidate.length >= 4 &&
        !/DOCUMENTO AUXILIAR|NOTA FISCAL|CONSUMIDOR|DANFE|SECRETARIA|FAZENDA|AV\s+|RUA\s+|RODOVIA\s+|^\d{5,8}\s*-/i.test(
          candidate
        )
      ) {
        storeName = candidate;
        break;
      }
    }
  }

  // Remove cabeçalho até o CNPJ e linhas de cabeçalho de tabela
  const bodyLines = (cnpjLineIdx >= 0 ? lines.slice(cnpjLineIdx + 1) : lines).filter(
    (l) =>
      !/DOCUMENTO AUXILIAR|Cupom\s*:|^Cod\s+Descr/i.test(l)
  );
  const flatText = bodyLines.join(' ');
  const danfeBlockRegex =
    /([A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9\s.,/&-]{2,80}?)\s*\(\s*C[oó]digo\s*:\s*([0-9A-Za-z-]+)\s*\)\s*Qtde\.?\s*:\s*([\d.,]+)\s*UN\.?\s*:\s*([A-Za-z]{1,6})\s*Vl\.?\s*Unit\.?\s*:\s*([\d.,]+)\s*(?:Vl\.?\s*Total|Valor\s*Total)?\s*:?\s*([\d.,]+)/gi;

  let m: RegExpExecArray | null;
  while ((m = danfeBlockRegex.exec(flatText)) !== null) {
    const rawName = m[1]
      .replace(/^.*?(?:Vl\.?\s*Total|Valor\s*Total)\s*:?\s*[\d.,]+\s+/i, '')
      .replace(/^(?:\d{3,14})\s+/i, '')
      .replace(/^(?:[\d.,]+)\s+/i, '')
      .trim();
    const code = m[2].trim();
    const qty = parseBrDecimal(m[3], 1);
    const unitRaw = m[4].trim().toUpperCase();
    const unit = unitRaw === 'KG' || unitRaw === 'LT' ? unitRaw : 'UN';
    const unitPrice = parseBrDecimal(m[5], 0);
    const totalPrice =
      parseBrDecimal(m[6], 0) || Math.round(qty * unitPrice * 100) / 100;

    if (rawName.length >= 2 && (unitPrice > 0 || totalPrice > 0)) {
      items.push({
        id: `txt-${idx++}`,
        name: rawName,
        barcode: code.length >= 4 ? code : undefined,
        quantity: qty > 0 ? qty : 1,
        unit,
        unitPrice: unitPrice > 0 ? unitPrice : totalPrice,
        totalPrice: totalPrice > 0 ? totalPrice : unitPrice,
      });
    }
  }

  // Padrão Alternativo (Cupom / Texto Tabular impresso como Supermercados BH):
  // Ex: "7896096007688 CHANT M AMEL 1L 1 TP x 25,98 25,98" ou "1526 PA BOV MOIDA RESF 0,954 kg x 39,90 38,06"
  if (items.length === 0) {
    const lineItemRegex =
      /^(?:\d{1,3}\s+)?(\d{3,14}\s+)?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9\s.,/-]{2,55}?)\s+(\d+(?:[.,]\d{1,3})?)\s*(UN|KG|LT|TP|PT|FR|VD|PC|CX|BD|SC|DZ|FD|GL|ML|GR|G)\s*[xX*]?\s*(?:R\$\s*)?(\d+(?:[.,]\d{2}))\s+(?:R\$\s*)?(\d+(?:[.,]\d{2}))$/i;

    for (const line of lines) {
      const lm = line.match(lineItemRegex);
      if (lm) {
        const barcode = lm[1] ? lm[1].trim() : undefined;
        const name = lm[2].trim();
        const qty = parseBrDecimal(lm[3], 1);
        const unit = lm[4].toUpperCase() === 'KG' ? 'KG' : 'UN';
        const unitPrice = parseBrDecimal(lm[5], 0);
        const totalPrice = parseBrDecimal(lm[6], 0);
        if (name && totalPrice > 0) {
          items.push({
            id: `tab-${idx++}`,
            name,
            barcode,
            quantity: qty,
            unit,
            unitPrice,
            totalPrice,
          });
        }
      }
    }
  }

  const totalMatch = flatText.match(
    /(?:Valor\s+a\s+pagar|Valor\s+Total\s+da\s+Nota|VALOR\s+TOTAL\s+R\$|Total\s+R\$)\s*(?:R\$)?\s*:?\s*([\d.,]{3,12})/i
  );
  const totalAmount = totalMatch
    ? parseBrDecimal(totalMatch[1], 0)
    : undefined;

  return {
    storeName,
    date,
    totalAmount: totalAmount && totalAmount > 0 ? totalAmount : undefined,
    accessKey,
    items,
  };
}

/**
 * Extrai produtos e estabelecimento do HTML de consulta pública da NFC-e across múltiplos estados da SEFAZ
 */
export function parseSefazHtml(html: string): {
  storeName?: string;
  totalAmount?: number;
  items: ScannedInvoiceItem[];
} {
  const items: ScannedInvoiceItem[] = [];

  // 1. Extrai nome da loja (id="u20" ou class="txtTopo" ou razão social)
  const storeMatch =
    html.match(/id=["']u20["'][^>]*>([\s\S]*?)<\//i) ||
    html.match(/class=["'][^"']*txtTopo[^"']*["'][^>]*>([\s\S]*?)<\//i) ||
    html.match(
      /Raz[aã]o\s+Social[\s\S]{0,120}?<(?:td|dd|strong)[^>]*>([\s\S]*?)<\//i
    );
  let storeName = storeMatch
    ? decodeHtmlEntities(storeMatch[1].replace(/<[^>]+>/g, ''))
    : undefined;

  // 2. Padrão A (Tabela com class="txtTit")
  const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  let idx = 1;

  while ((match = trRegex.exec(html)) !== null) {
    const rowHtml = match[1];
    if (!/txtTit/i.test(rowHtml)) continue;

    const nameMatch = rowHtml.match(
      /class=["'][^"']*txtTit[^"']*["'][^>]*>([\s\S]*?)<\//i
    );
    const codeMatch = rowHtml.match(
      /class=["'][^"']*RCod[^"']*["'][^>]*>([\s\S]*?)<\//i
    );
    const qtdMatch =
      rowHtml.match(
        /class=["'][^"']*Rqtd[^"']*["'][^>]*>[\s\S]*?:<\/strong>([\s\S]*?)<\//i
      ) ||
      rowHtml.match(
        /class=["'][^"']*Rqtd[^"']*["'][^>]*>([\s\S]*?)<\//i
      );
    const unMatch =
      rowHtml.match(
        /class=["'][^"']*RUN[^"']*["'][^>]*>[\s\S]*?:<\/strong>([\s\S]*?)<\//i
      ) ||
      rowHtml.match(
        /class=["'][^"']*RUN[^"']*["'][^>]*>([\s\S]*?)<\//i
      );
    const unitValMatch =
      rowHtml.match(
        /class=["'][^"']*RvlUnit[^"']*["'][^>]*>[\s\S]*?:<\/strong>([\s\S]*?)<\//i
      ) ||
      rowHtml.match(
        /class=["'][^"']*RvlUnit[^"']*["'][^>]*>([\s\S]*?)<\//i
      );
    const totalValMatch = rowHtml.match(
      /class=["'][^"']*valor[^"']*["'][^>]*>([\s\S]*?)<\//i
    );

    const rawName = nameMatch
      ? decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, ''))
      : '';
    if (!rawName) continue;

    const rawCode = codeMatch
      ? decodeHtmlEntities(codeMatch[1].replace(/<[^>]+>/g, '')).replace(
          /\D/g,
          ''
        )
      : undefined;

    const quantity = parseBrDecimal(
      qtdMatch?.[1]?.replace(/Qtde\.?:/i, ''),
      1
    );
    const rawUnit = unMatch
      ? decodeHtmlEntities(unMatch[1].replace(/<[^>]+>/g, ''))
          .replace(/UN\.?:/i, '')
          .trim()
          .toUpperCase()
      : 'UN';
    const unit =
      rawUnit === 'KG' || rawUnit === 'LT' || rawUnit === 'UN' ? rawUnit : 'UN';

    const unitPrice = parseBrDecimal(
      unitValMatch?.[1]?.replace(/Vl\.?\s*Unit\.?:/i, ''),
      0
    );
    const totalPrice =
      parseBrDecimal(totalValMatch?.[1], 0) ||
      Math.round(quantity * unitPrice * 100) / 100;

    const resolvedUnitPrice =
      unitPrice > 0
        ? unitPrice
        : quantity > 0
        ? Math.round((totalPrice / quantity) * 100) / 100
        : totalPrice;

    if (resolvedUnitPrice > 0 || totalPrice > 0) {
      items.push({
        id: `sefaz-${idx++}`,
        name: rawName,
        barcode: rawCode && rawCode.length >= 8 ? rawCode : undefined,
        quantity: quantity > 0 ? quantity : 1,
        unit,
        unitPrice: resolvedUnitPrice,
        totalPrice: totalPrice > 0 ? totalPrice : resolvedUnitPrice,
      });
    }
  }

  // 3. Padrão B (Tabelas de colunas <td> como SEFAZ MG / CE)
  if (items.length === 0) {
    trRegex.lastIndex = 0;
    while ((match = trRegex.exec(html)) !== null) {
      const rowHtml = match[1];
      const tdMatches = [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
      if (tdMatches.length >= 4) {
        const cols = tdMatches.map((m) =>
          decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ''))
        );
        const nameCol = cols.find(
          (c) =>
            c.length >= 4 &&
            /[A-Za-zÀ-ÿ]{3,}/.test(c) &&
            !/^(UN|KG|LT|PC|CX)$/i.test(c)
        );
        const unitCol = cols.find((c) => /^(UN|KG|LT|PC|CX|GR|ML)$/i.test(c));
        const numericCols = cols
          .filter((c) => /^\d+([.,]\d+)?$/.test(c.replace(/^R\$\s*/, '')))
          .map((c) => parseBrDecimal(c, 0))
          .filter((n) => n > 0);

        if (nameCol && unitCol && numericCols.length >= 2) {
          const quantity = numericCols[0];
          const totalPrice = numericCols[numericCols.length - 1];
          const unitPrice =
            numericCols.length >= 3
              ? numericCols[numericCols.length - 2]
              : Math.round((totalPrice / (quantity || 1)) * 100) / 100;

          items.push({
            id: `sefaz-td-${idx++}`,
            name: nameCol,
            quantity: quantity > 0 ? quantity : 1,
            unit: unitCol.toUpperCase() === 'KG' ? 'KG' : 'UN',
            unitPrice,
            totalPrice,
          });
        }
      }
    }
  }

  // 4. Padrão C: Extrator Universal por Texto Puro (jQuery Mobile, listas, etc.)
  let plainResultTotal: number | undefined;
  if (items.length === 0) {
    const plainParsed = parseSefazPlainText(html);
    if (plainParsed.items.length > 0) {
      items.push(...plainParsed.items);
      if (!storeName && plainParsed.storeName) {
        storeName = plainParsed.storeName;
      }
      plainResultTotal = plainParsed.totalAmount;
    }
  }

  const totalMatch =
    html.match(
      /class=["'][^"']*txtMax[^"']*["'][^>]*>([\s\S]*?)<\//i
    ) ||
    html.match(
      /Valor\s+a\s+pagar[\s\S]{0,120}?([\d.,]{3,12})/i
    );
  const parsedTotal = totalMatch
    ? parseBrDecimal(totalMatch[1], 0)
    : plainResultTotal;

  return {
    storeName,
    totalAmount: parsedTotal && parsedTotal > 0 ? parsedTotal : undefined,
    items,
  };
}

/**
 * Faz o fetch da URL da SEFAZ seguindo redirecionamentos, iframes e framesets
 */
async function fetchSefazHtmlWithIframeSupport(
  rawUrl: string
): Promise<string | null> {
  const normalizedUrl = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : `https://${rawUrl}`;

  const urlsToTry = normalizedUrl.startsWith('http://')
    ? [normalizedUrl.replace(/^http:\/\//i, 'https://'), normalizedUrl]
    : [normalizedUrl];

  const headers = {
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8',
    'User-Agent':
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  };

  for (const targetUrl of urlsToTry) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);
      const response = await fetch(targetUrl, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!response.ok) continue;
      const html = await response.text();
      if (!html || html.length < 80) continue;

      const initialParse = parseSefazHtml(html);
      if (initialParse.items.length > 0) {
        return html;
      }

      // Verifica <iframe src="...">, <frame src="..."> ou meta refresh
      const childUrlMatch =
        html.match(/<(?:iframe|frame)\b[^>]+src=["']([^"']+)["']/i) ||
        html.match(
          /<meta\b[^>]+http-equiv=["']refresh["'][^>]+content=["'][^"']*url=([^"'\s>]+)/i
        );

      if (childUrlMatch?.[1]) {
        const childSrc = decodeHtmlEntities(childUrlMatch[1]);
        const resolvedChildUrl = childSrc.startsWith('http')
          ? childSrc
          : new URL(childSrc, targetUrl).toString();

        const controller2 = new AbortController();
        const timeoutId2 = setTimeout(() => controller2.abort(), 6000);
        const childResp = await fetch(resolvedChildUrl, {
          method: 'GET',
          headers,
          signal: controller2.signal,
        });
        clearTimeout(timeoutId2);

        if (childResp.ok) {
          const childHtml = await childResp.text();
          if (childHtml && childHtml.length > 80) {
            return childHtml;
          }
        }
      }

      return html;
    } catch {
      // Tenta próxima variação de URL
    }
  }

  return null;
}

/**
 * Retorna os itens de demonstração APENAS quando o usuário clica explicitamente em "Simular Leitura"
 */
export function getSimulatedNfceResult(
  accessKey?: string,
  rawQrData?: string
): ScannedInvoiceResult {
  const resolvedKey = accessKey || DEMO_SAMPLE_KEY;
  const meta = decodeNfceAccessKey(resolvedKey);

  return {
    storeName: 'Supermercado Pão & Cia (Simulação)',
    date: new Date().toISOString().split('T')[0],
    totalAmount: 184.4,
    accessKey: resolvedKey,
    rawQrData: rawQrData || resolvedKey,
    ufSigla: meta?.ufSigla || 'SP',
    cnpjFormatted: meta?.cnpjFormatted || '12.345.678/0001-90',
    origin: 'qr_nfce',
    isSimulated: true,
    items: [
      {
        id: '1',
        name: 'Arroz Tipo 1 Camil 5kg',
        barcode: '7896006711124',
        quantity: 1,
        unit: 'UN',
        unitPrice: 29.9,
        totalPrice: 29.9,
        previousPrice: 32.5,
      },
      {
        id: '2',
        name: 'Feijão Carioca Kicaldo 1kg',
        barcode: '7896006722235',
        quantity: 2,
        unit: 'UN',
        unitPrice: 7.9,
        totalPrice: 15.8,
        previousPrice: 7.5,
      },
      {
        id: '3',
        name: 'Leite Integral Piracanjuba 1L',
        barcode: '7898215150015',
        quantity: 6,
        unit: 'UN',
        unitPrice: 4.89,
        totalPrice: 29.34,
        previousPrice: 5.49,
      },
      {
        id: '4',
        name: 'Azeite de Oliva Extra Virgem 500ml',
        barcode: '7891234567890',
        quantity: 1,
        unit: 'UN',
        unitPrice: 42.9,
        totalPrice: 42.9,
        previousPrice: 36.9,
      },
      {
        id: '5',
        name: 'Detergente Líquido Ypê 500ml',
        barcode: '7891022101015',
        quantity: 4,
        unit: 'UN',
        unitPrice: 2.79,
        totalPrice: 11.16,
        previousPrice: 2.79,
      },
      {
        id: '6',
        name: 'Sabão em Pó Omo Lavagem Perfeita 1.6kg',
        barcode: '7891030012345',
        quantity: 1,
        unit: 'UN',
        unitPrice: 28.9,
        totalPrice: 28.9,
        previousPrice: 29.9,
      },
      {
        id: '7',
        name: 'Banana Prata',
        quantity: 1.8,
        unit: 'KG',
        unitPrice: 8.9,
        totalPrice: 16.02,
        previousPrice: 7.5,
      },
      {
        id: '8',
        name: 'Café Torrado e Moído Pilão 500g',
        barcode: '7891000100012',
        quantity: 1,
        unit: 'UN',
        unitPrice: 19.38,
        totalPrice: 19.38,
        previousPrice: 17.9,
      },
    ],
  };
}

/**
 * Faz a extração e parsing dos dados a partir do QR Code da NFC-e (SEFAZ).
 */
export async function parseNfceQrCode(
  qrData: string,
  options?: { allowDemoFallback?: boolean }
): Promise<ScannedInvoiceResult> {
  const trimmed = (qrData || '').trim();
  const isDemoInput =
    !trimmed ||
    trimmed.includes(DEMO_SAMPLE_KEY) ||
    trimmed === 'https://sefaz.sp.gov.br/nfce?p=invalid';

  const allowDemo = options?.allowDemoFallback ?? isDemoInput;

  const matchKey = trimmed.match(/[0-9]{44}/);
  const accessKey = matchKey ? matchKey[0] : undefined;
  const keyMeta = accessKey ? decodeNfceAccessKey(accessKey) : null;

  if (isDemoInput && allowDemo) {
    return getSimulatedNfceResult(accessKey, trimmed);
  }

  const validation = validateReceiptQrCode(trimmed);
  if (!validation.valid) {
    if (allowDemo) {
      return getSimulatedNfceResult(accessKey, trimmed);
    }
    throw new Error(
      validation.reason ||
        'O código escaneado não é um QR Code de Nota Fiscal válido.'
    );
  }

  if (validation.kind === 'sat_pipe') {
    return {
      storeName: keyMeta
        ? `Estabelecimento SAT (${keyMeta.ufSigla} • Nota #${keyMeta.invoiceNumber})`
        : 'Cupom Fiscal SAT',
      date: validation.satDate || new Date().toISOString().split('T')[0],
      totalAmount: validation.satTotal || 0,
      accessKey: keyMeta?.accessKey,
      rawQrData: trimmed,
      ufSigla: keyMeta?.ufSigla,
      cnpjFormatted: keyMeta?.cnpjFormatted,
      origin: 'qr_nfce',
      requiresPhotoFallback: true,
      fallbackReason:
        'Este cupom é um CF-e SAT (contém a Chave e o Valor Total de R$ ' +
        (validation.satTotal?.toFixed(2) || '0,00') +
        ', sem link de itens). Você pode fotografar o cupom ou consultar na SEFAZ!',
      items: [],
    };
  }

  if (validation.kind === 'nfce_url') {
    const normalizedSefazUrl = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

    const html = await fetchSefazHtmlWithIframeSupport(normalizedSefazUrl);
    if (html) {
      const parsed = parseSefazHtml(html);
      if (parsed.items.length > 0) {
        const sumItems = parsed.items.reduce(
          (acc, i) => acc + i.totalPrice,
          0
        );
        return {
          storeName:
            parsed.storeName ||
            (keyMeta
              ? `Supermercado (${keyMeta.ufSigla} • NFC-e #${keyMeta.invoiceNumber})`
              : 'Supermercado NFC-e SEFAZ'),
          date: new Date().toISOString().split('T')[0],
          totalAmount:
            parsed.totalAmount || Math.round(sumItems * 100) / 100,
          accessKey: keyMeta?.accessKey,
          rawQrData: trimmed,
          ufSigla: keyMeta?.ufSigla,
          cnpjFormatted: keyMeta?.cnpjFormatted,
          origin: 'qr_nfce',
          items: parsed.items,
        };
      }
    }

    if (allowDemo) {
      return getSimulatedNfceResult(accessKey, trimmed);
    }

    return {
      storeName: keyMeta
        ? `Nota Fiscal (${keyMeta.ufSigla} • #${keyMeta.invoiceNumber})`
        : 'Nota Fiscal NFC-e',
      date: new Date().toISOString().split('T')[0],
      totalAmount: 0,
      accessKey: keyMeta?.accessKey,
      rawQrData: trimmed,
      ufSigla: keyMeta?.ufSigla,
      cnpjFormatted: keyMeta?.cnpjFormatted,
      origin: 'qr_nfce',
      requiresPhotoFallback: true,
      requiresCaptchaResolution: true,
      sefazUrl: normalizedSefazUrl,
      fallbackReason:
        'O portal da SEFAZ pediu confirmação de CAPTCHA para liberar os itens desta nota. Você pode resolver o CAPTCHA abrindo a nota na SEFAZ e colando o texto aqui, ou fotografar o papel!',
      items: [],
    };
  }

  if (allowDemo) {
    return getSimulatedNfceResult(accessKey, trimmed);
  }

  return {
    storeName: keyMeta
      ? `Nota Fiscal (${keyMeta.ufSigla} • #${keyMeta.invoiceNumber})`
      : 'Nota Fiscal',
    date: new Date().toISOString().split('T')[0],
    totalAmount: 0,
    accessKey: keyMeta?.accessKey,
    rawQrData: trimmed,
    ufSigla: keyMeta?.ufSigla,
    cnpjFormatted: keyMeta?.cnpjFormatted,
    origin: 'qr_nfce',
    requiresPhotoFallback: true,
    fallbackReason:
      'Chave de 44 dígitos identificada. Tire uma foto do cupom ou cole os itens da consulta SEFAZ!',
    items: [],
  };
}
