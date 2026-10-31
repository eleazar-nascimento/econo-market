import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScannedInvoiceResult } from './nfceParser';

const GEMINI_KEY_STORAGE_ID = '@economarket:gemini_api_key_v1';
// Fallback da chave de desenvolvimento para garantir funcionamento mesmo em builds APK onde o .env está no .gitignore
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
 * Usa quality 0.45 para evitar payloads Base64 gigantes (>10MB) em câmeras de 48MP/50MP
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
 * Monta a lista de endpoints candidatos de acordo com o formato da chave:
 * - Chaves "AQ...." pertencem ao Google Cloud Vertex AI Express Mode (aiplatform.googleapis.com)
 * - Chaves "AIza...." pertencem ao Google AI Studio (generativelanguage.googleapis.com)
 */
function buildCandidateEndpoints(apiKey: string): string[] {
  const encodedKey = encodeURIComponent(apiKey);
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];

  const vertexEndpoints = models.map(
    (m) =>
      `https://aiplatform.googleapis.com/v1/publishers/google/models/${m}:generateContent?key=${encodedKey}`
  );
  const aiStudioEndpoints = models.map(
    (m) =>
      `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodedKey}`
  );

  if (apiKey.startsWith('AQ.')) {
    return [...vertexEndpoints, ...aiStudioEndpoints];
  }
  return [...aiStudioEndpoints, ...vertexEndpoints];
}

/**
 * Envia a imagem real do cupom para o modelo Gemini Flash Multimodal
 * extraindo EXCLUSIVAMENTE os produtos, quantidades e valores impressos na nota.
 * Suporta tanto chaves Google AI Studio (AIza...) quanto chaves Vertex AI Express (AQ...).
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
   - Mantenha a descrição fiel ao produto real impresso na nota (apenas expanda abreviações óbvias mantendo marca e peso reais se escritos na linha).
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

  // Detecta mimeType caso venha como data URI, senão assume image/jpeg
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

  const candidateEndpoints = buildCandidateEndpoints(apiKey);
  let lastErrorText = '';
  let lastStatus = 0;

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
              // "role": "user" é exigido pelo endpoint Vertex AI (aiplatform.googleapis.com) e aceito pelo AI Studio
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
        lastStatus = response.status;
        lastErrorText = await response.text();
        continue;
      }

      const data = await response.json();
      const rawText =
        data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const cleanedJson = rawText
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      let parsed: any;
      try {
        parsed = JSON.parse(cleanedJson);
      } catch {
        // Caso o modelo tenha retornado texto com JSON embutido, extrai o primeiro bloco { ... }
        const jsonBlockMatch = cleanedJson.match(/\{[\s\S]*\}/);
        if (!jsonBlockMatch) {
          throw new Error(
            'A IA não conseguiu estruturar os dados desta foto. Tente tirar uma foto mais próxima dos itens da nota.'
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
            unit:
              String(item.unit || 'UN').toUpperCase() === 'KG' ? 'KG' : 'UN',
            unitPrice: resolvedUnit,
            totalPrice: tPrice > 0 ? tPrice : resolvedUnit,
          };
        })
        .filter((i: any) => i.name.length > 1 && i.totalPrice > 0);

      if (validItems.length === 0) {
        throw new Error(
          'Nenhum produto legível foi encontrado na foto. Enquadre de perto a lista de itens e preços do cupom fiscal com boa iluminação.'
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
        origin: 'ocr_photo',
        items: validItems,
      };
    } catch (innerErr: any) {
      // Se já for um erro de validação de itens da imagem, propaga direto para o usuário
      if (
        innerErr?.message?.includes('Nenhum produto legível') ||
        innerErr?.message?.includes('não conseguiu estruturar')
      ) {
        throw innerErr;
      }
      lastErrorText = innerErr?.message || String(innerErr);
    }
  }

  if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403) {
    const err = new Error(
      'Não foi possível autenticar sua chave na API Gemini. Toque em "Chave IA" no topo da tela para verificar ou atualizar sua chave (AIza... ou AQ...).'
    );
    (err as any).code = 'INVALID_API_KEY';
    throw err;
  }

  throw new Error(
    `Falha ao analisar a imagem com o Gemini (HTTP ${lastStatus || 'Rede'}): verifique sua conexão com a internet e tente novamente.`
  );
}
