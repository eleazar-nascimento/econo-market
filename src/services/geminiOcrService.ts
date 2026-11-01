import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScannedInvoiceResult } from './nfceParser';

const GEMINI_KEY_STORAGE_ID = '@economarket:gemini_api_key_v1';
const DEFAULT_FALLBACK_KEY =
  'AQ.Ab8RN6KQlJi4Q_eugZwqNemfjKsGCYHdE7ka2wKW6Mo24SCGgQ';

let memoryCachedApiKey: string | null = null;

/**
 * Salva uma chave de API do Gemini (Google AI Studio "AIza..." ou Vertex AI "AQ...") diretamente no aparelho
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
    // Fallback em memória caso AsyncStorage não esteja disponível no ambiente de teste
  }
}

/**
 * Recupera a chave da API Gemini salva no aparelho, definida no .env ou fallback configurado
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
    // Ignora erro em ambiente Node de teste
  }

  const envKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (envKey && envKey.length > 10) {
    return envKey;
  }

  return DEFAULT_FALLBACK_KEY;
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

  // 1. Se for chave do Google AI Studio (AIza...), consulta a lista oficial de modelos ativos na conta
  if (!apiKey.startsWith('AQ.')) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4000);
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
              String(m.name || '').includes('gemini')
          )
          .map((m: any) => String(m.name).replace(/^models\//, ''));

        // Prioriza modelos flash 2.5 -> 2.0 -> 1.5 -> pro
        const preferredOrder = [
          'gemini-2.5-flash',
          'gemini-2.0-flash',
          'gemini-2.0-flash-001',
          'gemini-1.5-flash-latest',
          'gemini-1.5-flash',
          'gemini-2.5-pro',
          'gemini-1.5-pro',
        ];

        for (const pref of preferredOrder) {
          const found = availableModels.find(
            (am) => am === pref || am.startsWith(pref)
          );
          if (found) {
            endpoints.push(
              `https://generativelanguage.googleapis.com/v1beta/models/${found}:generateContent?key=${encodedKey}`
            );
          }
        }

        // Adiciona qualquer outro modelo Gemini suportado como fallback
        for (const am of availableModels) {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${am}:generateContent?key=${encodedKey}`;
          if (!endpoints.includes(url)) {
            endpoints.push(url);
          }
        }

        if (endpoints.length > 0) {
          return endpoints;
        }
      }
    } catch {
      // Prossegue para lista estática se a listagem falhar
    }
  }

  // 2. Endpoints Vertex AI Express Mode (v1beta1 é o caminho oficial para chaves AQ.... sem project/location)
  const vertexModels = [
    'gemini-2.5-flash',
    'gemini-2.0-flash-001',
    'gemini-2.0-flash',
    'gemini-1.5-flash-002',
    'gemini-1.5-flash',
  ];
  const vertexV1Beta1 = vertexModels.map(
    (m) =>
      `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/${m}:generateContent?key=${encodedKey}`
  );
  const vertexV1 = vertexModels.map(
    (m) =>
      `https://aiplatform.googleapis.com/v1/publishers/google/models/${m}:generateContent?key=${encodedKey}`
  );

  // 3. Endpoints Google AI Studio (v1beta e v1)
  const studioModels = [
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-2.0-flash-001',
    'gemini-1.5-flash-latest',
    'gemini-1.5-flash',
  ];
  const studioV1Beta = studioModels.map(
    (m) =>
      `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodedKey}`
  );
  const studioV1 = studioModels.map(
    (m) =>
      `https://generativelanguage.googleapis.com/v1/models/${m}:generateContent?key=${encodedKey}`
  );

  if (apiKey.startsWith('AQ.')) {
    return [...vertexV1Beta1, ...vertexV1, ...studioV1Beta];
  }

  return [...studioV1Beta, ...studioV1, ...vertexV1Beta1];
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

      return {
        id: String(item.id || `ocr-${idx + 1}`),
        name: String(item.name || '').trim(),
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

  const apiKey = await getEffectiveGeminiApiKey();

  if (!apiKey) {
    if (options?.allowDemoFallback) {
      return getSimulatedPhotoOcrResult();
    }
    const err = new Error(
      'Chave da API Gemini não encontrada. Toque em "Chave IA" no canto superior direito para configurar sua chave.'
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
      `A chave de IA configurada retornou HTTP ${primaryStatus} nos modelos Gemini. Toque em "Chave IA" no topo da tela e cole uma chave gratuita do Google AI Studio (aistudio.google.com, começa com "AIza...").`
    );
    (err as any).code = 'INVALID_API_KEY';
    throw err;
  }

  throw new Error(
    `Não foi possível conectar ao Gemini Vision (${
      primaryStatus || 'Rede'
    }). Verifique sua internet ou atualize sua chave em "Chave IA".`
  );
}

/**
 * Extrai itens a partir do texto/HTML de uma página da SEFAZ (após o usuário resolver o CAPTCHA)
 */
export async function parseSefazContentWithGemini(
  pageTextOrHtml: string,
  accessKey?: string
): Promise<ScannedInvoiceResult> {
  const apiKey = await getEffectiveGeminiApiKey();
  if (!apiKey) {
    throw new Error('Configure sua Chave IA para extrair textos complexos.');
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
