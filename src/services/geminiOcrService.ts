import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScannedInvoiceResult } from './nfceParser';

const GEMINI_KEY_STORAGE_ID = '@economarket:gemini_api_key_v1';

let memoryCachedApiKey: string | null = null;

function getSupabaseEdgeConfig(): { url: string; anonKey: string } | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '');
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (url && url.startsWith('http') && anonKey && anonKey.length > 20) {
    return { url, anonKey };
  }
  return null;
}

async function callSupabaseScanReceiptEdge(payload: {
  imageBase64?: string;
  mimeType?: string;
  sefazText?: string;
  accessKey?: string;
}): Promise<{ ok: boolean; status: number; rawText: string; errorCode?: string }> {
  const cfg = getSupabaseEdgeConfig();
  if (!cfg) {
    return { ok: false, status: 0, rawText: '' };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: cfg.anonKey,
  };
  if (cfg.anonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${cfg.anonKey}`;
  }

  const resp = await fetch(`${cfg.url}/functions/v1/scan-receipt`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const text = await resp.text();
  if (resp.ok) {
    return { ok: true, status: resp.status, rawText: text };
  }

  let errorCode: string | undefined;
  try {
    const parsedErr = JSON.parse(text);
    errorCode = parsedErr?.code;
  } catch {
    // ignora
  }

  return { ok: false, status: resp.status, rawText: text, errorCode };
}

/**
 * Salva a chave de API internamente no armazenamento seguro do dispositivo (sem exibir na interface).
 */
export async function saveCustomGeminiApiKey(apiKey: string): Promise<void> {
  const cleaned = apiKey.trim();
  memoryCachedApiKey = cleaned || null;
  try {
    if (cleaned) {
      await AsyncStorage.setItem(GEMINI_KEY_STORAGE_ID, cleaned);
    } else {
      await AsyncStorage.removeItem(GEMINI_KEY_STORAGE_ID);
    }
  } catch {
    // Fallback em memória
  }
}

/**
 * Recupera a chave da API Gemini de forma segura e transparente para o app.
 * A chave NUNCA deve ser exposta ou renderizada para o usuário final.
 */
export async function getEffectiveGeminiApiKey(): Promise<string | undefined> {
  if (memoryCachedApiKey) {
    return memoryCachedApiKey;
  }
  try {
    const saved = await AsyncStorage.getItem(GEMINI_KEY_STORAGE_ID);
    if (saved && saved.trim().length > 10) {
      memoryCachedApiKey = saved.trim();
      return memoryCachedApiKey;
    }
  } catch {
    // Silencia em ambiente de testes
  }

  const envKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (envKey && envKey.length > 10) {
    return envKey;
  }

  return undefined;
}

/**
 * Abre a câmera nativa do sistema para fotografar o cupom fiscal
 */
export async function takeCupomPhoto(): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Permissão de câmera não concedida.');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.45,
    base64: true,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  if (!result.assets[0].base64) {
    throw new Error(
      'Não foi possível converter a foto capturada em Base64. Tente novamente.'
    );
  }

  return result.assets[0].base64;
}

/**
 * Abre a galeria para selecionar uma foto de cupom já tirada
 */
export async function pickCupomFromGallery(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.5,
    base64: true,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  if (!result.assets[0].base64) {
    throw new Error(
      'Não foi possível ler os dados da imagem selecionada na galeria.'
    );
  }

  return result.assets[0].base64;
}

/**
 * Retorna dados de simulação APENAS quando acionado pelo botão explícito de demonstração
 */
export function getSimulatedPhotoOcrResult(): ScannedInvoiceResult {
  return {
    storeName: 'Hipermercado Extra (Simulação IA)',
    date: new Date().toISOString().split('T')[0],
    totalAmount: 115.43,
    origin: 'ocr_photo',
    isSimulated: true,
    items: [
      {
        id: 'gemini-1',
        name: 'Óleo de Soja Liza 900ml',
        quantity: 2,
        unit: 'UN',
        unitPrice: 6.89,
        totalPrice: 13.78,
        previousPrice: 7.49,
      },
      {
        id: 'gemini-2',
        name: 'Açúcar Refinado União 1kg',
        quantity: 2,
        unit: 'UN',
        unitPrice: 4.69,
        totalPrice: 9.38,
        previousPrice: 4.29,
      },
      {
        id: 'gemini-3',
        name: 'Papel Higiênico Neve 12 Rolos',
        quantity: 1,
        unit: 'UN',
        unitPrice: 24.9,
        totalPrice: 24.9,
        previousPrice: 26.9,
      },
      {
        id: 'gemini-4',
        name: 'Peito de Frango Congelado 1kg',
        quantity: 2,
        unit: 'KG',
        unitPrice: 18.9,
        totalPrice: 37.8,
        previousPrice: 17.5,
      },
      {
        id: 'gemini-5',
        name: 'Manteiga com Sal Aviação 200g',
        quantity: 1,
        unit: 'UN',
        unitPrice: 14.9,
        totalPrice: 14.9,
        previousPrice: 13.9,
      },
      {
        id: 'gemini-6',
        name: 'Macarrão Espaguete Barilla 500g',
        quantity: 3,
        unit: 'UN',
        unitPrice: 4.89,
        totalPrice: 14.67,
        previousPrice: 5.29,
      },
    ],
  };
}

/**
 * Descobre dinamicamente os endpoints de modelos disponíveis para a chave informada,
 * evitando erros HTTP 404 por mudança de versão de modelo (v1beta1 / v1beta / v1).
 */
async function resolveCandidateEndpoints(apiKey: string): Promise<string[]> {
  const encodedKey = encodeURIComponent(apiKey.trim());
  const endpoints: string[] = [];

  // Ordem de prioridade validada em produção: modelos 3.x ativos (evita erro 404 "no longer available to new users" do 2.5/2.0)
  const preferredOrder = [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash',
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.8-flash',
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
    'gemini-2.5-flash',
  ];

  // 1. Consulta a lista oficial de modelos ativos na conta (funciona tanto para AIza... quanto para AQ.... no Generative Language API)
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 3500);
    const listResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodedKey}`,
      { signal: controller.signal }
    );
    clearTimeout(t);

    if (listResp.ok) {
      const listData = await listResp.json();
      const availableModels: string[] = (listData?.models || [])
        .filter(
          (m: any) =>
            Array.isArray(m.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent') &&
            String(m.name || '').includes('gemini') &&
            !String(m.name || '').includes('tts') &&
            !String(m.name || '').includes('image')
        )
        .map((m: any) => String(m.name).replace(/^models\//, ''));

      for (const pref of preferredOrder) {
        const found = availableModels.find((am) => am === pref);
        if (found) {
          endpoints.push(
            `https://generativelanguage.googleapis.com/v1beta/models/${found}:generateContent?key=${encodedKey}`
          );
        }
      }

      if (endpoints.length > 0) {
        return endpoints;
      }
    }
  } catch {
    // Prossegue para lista estática se a listagem falhar
  }

  // 2. Fallback estático priorizando a família Gemini 3.x Flash no Generative Language API + Vertex AI Express Mode
  const studioV1Beta = preferredOrder.map(
    (m) =>
      `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodedKey}`
  );
  const vertexV1Beta1 = [
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-2.5-flash',
    'gemini-2.0-flash-001',
  ].map(
    (m) =>
      `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/${m}:generateContent?key=${encodedKey}`
  );

  return [...studioV1Beta, ...vertexV1Beta1];
}

/**
 * Testa rapidamente se a chave Gemini configurada está respondendo com sucesso
 */
export async function testGeminiApiKeyConnection(
  customKey?: string
): Promise<{ ok: boolean; message: string }> {
  const keyToTest = customKey?.trim() || (await getEffectiveGeminiApiKey());
  if (!keyToTest) {
    return {
      ok: false,
      message: 'Nenhuma chave informada.',
    };
  }

  const endpoints = await resolveCandidateEndpoints(keyToTest);
  let lastErr = '';

  for (const endpoint of endpoints.slice(0, 6)) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Responda apenas OK' }] }],
          generationConfig: { maxOutputTokens: 10 },
        }),
      });

      if (resp.ok) {
        const modelMatch = endpoint.match(/models\/([^:]+):/);
        return {
          ok: true,
          message: `Conectado com sucesso ao modelo ${
            modelMatch?.[1] || 'Gemini Flash'
          }!`,
        };
      }
      const errBody = await resp.text();
      lastErr = `HTTP ${resp.status}: ${errBody.slice(0, 100)}`;
    } catch (e: any) {
      lastErr = e?.message || 'Erro de rede';
    }
  }

  return {
    ok: false,
    message: `Não foi possível autenticar a chave (${lastErr}). Gere uma chave gratuita em aistudio.google.com (começa com AIza...).`,
  };
}

function parseGeminiReceiptJson(
  rawText: string,
  origin: 'ocr_photo' | 'qr_nfce'
): ScannedInvoiceResult {
  const cleanedJson = rawText
    .replace(/^```json\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  let parsed: any;
  try {
    parsed = JSON.parse(cleanedJson);
  } catch {
    const jsonBlockMatch = cleanedJson.match(/\{[\s\S]*\}/);
    if (!jsonBlockMatch) {
      throw new Error(
        'A IA não conseguiu estruturar os dados desta nota. Tente aproximar a imagem dos itens.'
      );
    }
    parsed = JSON.parse(jsonBlockMatch[0]);
  }

  const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
  const validItems = rawItems
    .map((item: any, idx: number) => {
      const qty = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
      const uPrice = Number(item.unitPrice) || 0;
      const tPrice =
        Number(item.totalPrice) || Math.round(qty * uPrice * 100) / 100;
      const resolvedUnit =
        uPrice > 0 ? uPrice : Math.round((tPrice / qty) * 100) / 100;

      const displayName = String(item.canonicalName || item.name || '').trim();
      return {
        id: String(item.id || `ocr-${idx + 1}`),
        name: displayName,
        barcode: item.barcode ? String(item.barcode).trim() : undefined,
        quantity: qty,
        unit: String(item.unit || 'UN').toUpperCase() === 'KG' ? 'KG' : 'UN',
        unitPrice: resolvedUnit,
        totalPrice: tPrice > 0 ? tPrice : resolvedUnit,
      };
    })
    .filter((i: any) => i.name.length > 1 && i.totalPrice > 0);

  if (validItems.length === 0) {
    throw new Error(
      'Nenhum produto legível foi encontrado. Certifique-se de que a lista de itens e preços da nota fiscal esteja visível.'
    );
  }

  const sumItems = validItems.reduce(
    (acc: number, i: any) => acc + i.totalPrice,
    0
  );
  const parsedTotal = Number(parsed.totalAmount);
  const resolvedTotal =
    Number.isFinite(parsedTotal) && parsedTotal > 0
      ? parsedTotal
      : Math.round(sumItems * 100) / 100;

  const cleanAccessKey = parsed.accessKey
    ? String(parsed.accessKey).replace(/\D/g, '')
    : undefined;

  const cleanCnpj = parsed.cnpj
    ? String(parsed.cnpj).replace(/\D/g, '')
    : undefined;

  return {
    storeName: String(parsed.storeName || 'Cupom Fiscal Escaneado').trim(),
    date:
      parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date))
        ? String(parsed.date)
        : new Date().toISOString().split('T')[0],
    totalAmount: resolvedTotal,
    accessKey:
      cleanAccessKey && cleanAccessKey.length === 44
        ? cleanAccessKey
        : undefined,
    cnpjFormatted:
      cleanCnpj && cleanCnpj.length === 14 ? cleanCnpj : undefined,
    origin,
    items: validItems,
  };
}

/**
 * Envia a imagem real do cupom para o modelo Gemini Flash Multimodal
 * extraindo EXCLUSIVAMENTE os produtos, quantidades e valores impressos na nota.
 */
export async function parseInvoicePhotoWithGemini(
  base64Image?: string | null,
  options?: { allowDemoFallback?: boolean }
): Promise<ScannedInvoiceResult> {
  if (!base64Image) {
    if (options?.allowDemoFallback) {
      return getSimulatedPhotoOcrResult();
    }
    throw new Error('Nenhuma imagem foi capturada para análise.');
  }

  let mimeType = 'image/jpeg';
  const mimeMatch = base64Image.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
  if (mimeMatch?.[1]) {
    mimeType = mimeMatch[1];
  }

  const cleanBase64 = base64Image
    .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
    .replace(/\s/g, '');

  if (cleanBase64.startsWith('file://') || cleanBase64.length < 100) {
    throw new Error(
      'A imagem capturada não pôde ser codificada em Base64. Tente tirar a foto novamente.'
    );
  }

  // 1. Prioridade de Produção: chama a Edge Function segura `/functions/v1/scan-receipt` no Supabase
  if (getSupabaseEdgeConfig()) {
    try {
      const edgeRes = await callSupabaseScanReceiptEdge({
        imageBase64: cleanBase64,
        mimeType,
      });
      if (edgeRes.ok) {
        return parseGeminiReceiptJson(edgeRes.rawText, 'ocr_photo');
      }
      if (edgeRes.errorCode === 'MISSING_SERVER_SECRET') {
        throw new Error(
          'Cadastre o secret GEMINI_API_KEY em Edge Functions → Secrets no painel do Supabase para ativar o leitor por foto.'
        );
      }
      if (edgeRes.status === 401 || edgeRes.status === 403) {
        throw new Error(
          'A chave GEMINI_API_KEY cadastrada no Supabase foi rejeitada pelo Google. Gere uma nova chave (AIza...) no Google AI Studio e atualize o secret.'
        );
      }
    } catch (edgeErr: any) {
      if (
        edgeErr?.message?.includes('GEMINI_API_KEY') ||
        edgeErr?.message?.includes('Nenhum produto legível') ||
        edgeErr?.message?.includes('não conseguiu estruturar')
      ) {
        throw edgeErr;
      }
      // Continua para fallback direto caso tenha chave local de desenvolvimento
    }
  }

  const apiKey = await getEffectiveGeminiApiKey();

  if (!apiKey) {
    const err = new Error(
      'O serviço de leitura por foto está aguardando a configuração do secret GEMINI_API_KEY no Supabase.'
    );
    (err as any).code = 'MISSING_API_KEY';
    throw err;
  }

  const prompt = `Você é um extrator contábil de alta precisão especializado em Cupons Fiscais brasileiros (NFC-e, CF-e SAT e Cupom Fiscal).
Leia EXCLUSIVAMENTE os dados reais impressos na imagem enviada.
PROIBIDO inventar produtos, marcas ou preços que não estejam escritos no cupom da foto.

Regras estritas de leitura de cupom fiscal brasileiro:
1. Identifique o nome do supermercado/estabelecimento no topo da nota ("storeName").
2. Identifique a data da compra ("date") no formato AAAA-MM-DD.
3. Se houver a Chave de Acesso de 44 dígitos numéricos impressa, extraia em "accessKey" (apenas os 44 números).
4. Para cada item comprado na tabela de produtos:
   - Ignore linhas de "ITEM CANCELADO", "CANCELAMENTO", "SUBTOTAL", "TROCO" ou impostos ("Tributos Totais").
   - Em cupons brasileiros, cada item costuma ter: CÓDIGO, DESCRIÇÃO, QTD, UN (UN, KG, LT), VL. UNITÁRIO e VL. TOTAL.
   - Se houver linha de "desconto no item" logo abaixo, subtraia do "totalPrice" do item e ajuste o "unitPrice".
   - Mantenha a descrição fiel ao produto real impresso na nota.
   - "quantity": número decimal (ex: 1, 2, 0.645).
   - "unit": "KG" se vendido por peso, ou "UN" para unidades.
   - "unitPrice": valor unitário exato pago.
   - "totalPrice": valor total da linha do item (quantity * unitPrice).
5. Se a imagem NÃO for um cupom fiscal ou estiver totalmente ilegível, retorne "items": [] (lista vazia).

Retorne APENAS o objeto JSON puro no formato abaixo:
{
  "storeName": "Nome Real do Mercado na Nota",
  "date": "AAAA-MM-DD",
  "accessKey": "",
  "totalAmount": 0.00,
  "items": [
    {
      "id": "1",
      "name": "Nome real do item impresso na nota",
      "barcode": "",
      "quantity": 1,
      "unit": "UN",
      "unitPrice": 0.00,
      "totalPrice": 0.00
    }
  ]
}`;

  const candidateEndpoints = await resolveCandidateEndpoints(apiKey);
  let primaryStatus = 0;
  let primaryErrorText = '';

  for (const endpoint of candidateEndpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.0,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        // Preserva o primeiro erro de autenticação/permissão (400/401/403) para não mascarar com 404 de endpoints secundários
        if (
          primaryStatus === 0 ||
          (primaryStatus === 404 && response.status !== 404)
        ) {
          primaryStatus = response.status;
          primaryErrorText = errText;
        }
        continue;
      }

      const data = await response.json();
      const rawText =
        data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      return parseGeminiReceiptJson(rawText, 'ocr_photo');
    } catch (innerErr: any) {
      if (
        innerErr?.message?.includes('Nenhum produto legível') ||
        innerErr?.message?.includes('não conseguiu estruturar')
      ) {
        throw innerErr;
      }
      if (!primaryErrorText) {
        primaryErrorText = innerErr?.message || String(innerErr);
      }
    }
  }

  if (
    primaryStatus === 400 ||
    primaryStatus === 401 ||
    primaryStatus === 403 ||
    primaryStatus === 404
  ) {
    const err = new Error(
      'Não foi possível autenticar o serviço de IA no momento. Tente novamente em instantes ou utilize a leitura por texto copiado da SEFAZ.'
    );
    (err as any).code = 'INVALID_API_KEY';
    throw err;
  }

  throw new Error(
    'Não foi possível conectar ao serviço de visão computacional da IA. Verifique sua conexão com a internet e tente novamente.'
  );
}

/**
 * Extrai itens a partir do texto/HTML de uma página da SEFAZ (após o usuário resolver o CAPTCHA)
 */
export async function parseSefazContentWithGemini(
  pageTextOrHtml: string,
  accessKey?: string
): Promise<ScannedInvoiceResult> {
  // 1. Prioridade de Produção: Edge Function segura no Supabase
  if (getSupabaseEdgeConfig()) {
    try {
      const edgeRes = await callSupabaseScanReceiptEdge({
        sefazText: pageTextOrHtml,
        accessKey,
      });
      if (edgeRes.ok) {
        const res = parseGeminiReceiptJson(edgeRes.rawText, 'qr_nfce');
        if (accessKey && !res.accessKey) {
          res.accessKey = accessKey;
        }
        return res;
      }
    } catch {
      // Fallback para chave local se disponível
    }
  }

  const apiKey = await getEffectiveGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'Cadastre o secret GEMINI_API_KEY no Supabase para extrair textos complexos da SEFAZ.'
    );
  }

  const strippedText = pageTextOrHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28000);

  const prompt = `Extraia os dados reais desta Nota Fiscal de Consumidor Eletrônica (NFC-e / SEFAZ) a partir do conteúdo da página abaixo.
Retorne APENAS um JSON puro no formato:
{
  "storeName": "Nome do Supermercado",
  "date": "AAAA-MM-DD",
  "accessKey": "${accessKey || ''}",
  "totalAmount": 0.00,
  "items": [
    {
      "id": "1",
      "name": "Nome do Produto",
      "barcode": "",
      "quantity": 1,
      "unit": "UN",
      "unitPrice": 0.00,
      "totalPrice": 0.00
    }
  ]
}

Conteúdo da Nota SEFAZ:
${strippedText}`;

  const candidateEndpoints = await resolveCandidateEndpoints(apiKey);
  for (const endpoint of candidateEndpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.0,
            responseMimeType: 'application/json',
          },
        }),
      });
      if (!response.ok) continue;
      const data = await response.json();
      const rawText =
        data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const res = parseGeminiReceiptJson(rawText, 'qr_nfce');
      if (accessKey && !res.accessKey) {
        res.accessKey = accessKey;
      }
      return res;
    } catch {
      // Tenta próximo endpoint
    }
  }

  throw new Error(
    'Não foi possível extrair os itens automaticamente do texto desta página.'
  );
}
