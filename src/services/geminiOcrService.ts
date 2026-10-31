import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScannedInvoiceResult } from './nfceParser';

const GEMINI_KEY_STORAGE_ID = '@economarket:gemini_api_key_v1';
let memoryCachedApiKey: string | null = null;

/**
 * Salva uma chave de API do Gemini (Google AI Studio) diretamente no aparelho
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
 * Recupera a chave da API Gemini salva no aparelho ou definida no .env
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
  return envKey && envKey.length > 10 ? envKey : undefined;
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
    quality: 0.8,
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
    quality: 0.8,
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
 * Envia a imagem real do cupom para o modelo Gemini Flash Multimodal
 * extraindo EXCLUSIVAMENTE os produtos, quantidades e valores impressos na nota.
 * NUNCA retorna dados fictícios quando uma foto real é enviada.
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
      'Chave da API Gemini não encontrada no aplicativo. Toque em "Chave IA" no canto superior direito para colar sua chave do Google AI Studio (AIza...).'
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

  const cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, '');

  if (cleanBase64.startsWith('file://') || cleanBase64.length < 100) {
    throw new Error(
      'A imagem capturada não pôde ser codificada corretamente. Tente tirar a foto novamente.'
    );
  }

  // Tenta gemini-2.5-flash e faz fallback automático para gemini-2.0-flash caso necessário
  const modelsToTry = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastErrorText = '';
  let lastStatus = 0;

  for (const modelName of modelsToTry) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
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
      }
    );

    if (!response.ok) {
      lastStatus = response.status;
      lastErrorText = await response.text();
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        break;
      }
      continue;
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    let parsed: any;
    try {
      parsed = JSON.parse(cleanedJson);
    } catch {
      throw new Error(
        'A IA não conseguiu estruturar os dados desta foto. Tente tirar uma foto mais próxima dos itens da nota.'
      );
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
        'Nenhum produto legível foi encontrado na foto. Certifique-se de enquadrar a lista de itens e valores do cupom fiscal com boa iluminação.'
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
  }

  if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403) {
    const err = new Error(
      'A chave da API Gemini configurada é inválida ou não é uma chave do Google AI Studio (deve começar com "AIza..."). Toque em "Chave IA" para configurar sua chave.'
    );
    (err as any).code = 'INVALID_API_KEY';
    throw err;
  }

  throw new Error(
    `Erro ao comunicar com o Gemini Vision (HTTP ${lastStatus}): ${lastErrorText.slice(
      0,
      120
    )}`
  );
}
