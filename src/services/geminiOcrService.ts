import * as ImagePicker from 'expo-image-picker';
import { ScannedInvoiceResult } from './nfceParser';

/**
 * Lê a chave pública do Gemini configurada no .env (EXPO_PUBLIC_GEMINI_API_KEY)
 */
function getGeminiApiKey(): string | undefined {
  return process.env.EXPO_PUBLIC_GEMINI_API_KEY;
}

/**
 * Abre a câmera para a dona de casa fotografar o cupom fiscal
 */
export async function takeCupomPhoto(): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Permissão de câmera não concedida');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    base64: true,
  });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  return result.assets[0].base64 || result.assets[0].uri;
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

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  return result.assets[0].base64 || result.assets[0].uri;
}

/**
 * Envia a imagem do cupom para o modelo Gemini 2.5 Flash Multimodal
 * extraindo produtos, quantidades, valores e total da compra.
 */
export async function parseInvoicePhotoWithGemini(
  base64OrUri?: string | null
): Promise<ScannedInvoiceResult> {
  const apiKey = getGeminiApiKey();

  // Caso esteja em modo offline ou sem imagem capturada, usa os dados simulados
  if (!apiKey || !base64OrUri) {
    console.log('ℹ️ Usando extrator mock/demonstração (chave ausente ou sem imagem base64)');
    return {
      storeName: 'Hipermercado Extra / Carrefour',
      date: new Date().toISOString().split('T')[0],
      totalAmount: 142.30,
      origin: 'ocr_photo',
      items: [
        {
          id: 'gemini-1',
          name: 'Óleo de Soja Liza 900ml',
          quantity: 2,
          unit: 'UN',
          unitPrice: 6.89,
          totalPrice: 13.78,
          previousPrice: 7.49, // Baixou (-8%)
        },
        {
          id: 'gemini-2',
          name: 'Açúcar Refinado União 1kg',
          quantity: 2,
          unit: 'UN',
          unitPrice: 4.69,
          totalPrice: 9.38,
          previousPrice: 4.29, // Subiu (+9.3%)
        },
        {
          id: 'gemini-3',
          name: 'Papel Higiênico Neve 12 Rolos',
          quantity: 1,
          unit: 'UN',
          unitPrice: 24.90,
          totalPrice: 24.90,
          previousPrice: 26.90, // Promoção (-7.4%)
        },
        {
          id: 'gemini-4',
          name: 'Peito de Frango Congelado 1kg',
          quantity: 2,
          unit: 'KG',
          unitPrice: 18.90,
          totalPrice: 37.80,
          previousPrice: 17.50, // Subiu
        },
        {
          id: 'gemini-5',
          name: 'Manteiga com Sal Aviação 200g',
          quantity: 1,
          unit: 'UN',
          unitPrice: 14.90,
          totalPrice: 14.90,
          previousPrice: 13.90, // Subiu
        },
        {
          id: 'gemini-6',
          name: 'Macarrão Espaguete Barilla 500g',
          quantity: 3,
          unit: 'UN',
          unitPrice: 4.89,
          totalPrice: 14.67,
          previousPrice: 5.29, // Mais barato
        },
      ],
    };
  }

  // Chamada Real à API do Gemini
  try {
    const prompt = `Você é um extrator especialista de cupons fiscais e notas de compras de supermercado brasileiras.
Analise a imagem deste cupom fiscal e extraia os dados estritamente no formato JSON estruturado a seguir:

{
  "storeName": "Nome do supermercado ou estabelecimento",
  "date": "AAAA-MM-DD",
  "totalAmount": 0.00,
  "items": [
    {
      "id": "1",
      "name": "Nome descritivo e limpo do produto (ex: Leite Integral Piracanjuba 1L)",
      "quantity": 1,
      "unit": "UN ou KG",
      "unitPrice": 0.00,
      "totalPrice": 0.00
    }
  ]
}

Regras:
1. Extraia todos os produtos comprados legíveis.
2. Limpe abreviações excessivas quando óbvio (ex: "ARROZ T1" -> "Arroz Tipo 1").
3. Retorne APENAS o JSON puro, sem markdown com crases adicionais.`;

    // Se o base64 contiver cabeçalho data:image/..., remove
    const cleanBase64 = base64OrUri.replace(/^data:image\/\w+;base64,/, '');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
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
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.warn('Gemini API Error Response:', errText);
      throw new Error(`Falha na API Gemini: ${response.status}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return {
      storeName: parsed.storeName || 'Supermercado',
      date: parsed.date || new Date().toISOString().split('T')[0],
      totalAmount: Number(parsed.totalAmount) || 0,
      origin: 'ocr_photo',
      items: (parsed.items || []).map((item: any, idx: number) => ({
        id: item.id || `ocr-${idx + 1}`,
        name: item.name,
        quantity: Number(item.quantity) || 1,
        unit: item.unit || 'UN',
        unitPrice: Number(item.unitPrice) || 0,
        totalPrice: Number(item.totalPrice) || Number(item.unitPrice) * (Number(item.quantity) || 1),
      })),
    };
  } catch (err) {
    console.error('Erro na chamada Gemini Flash:', err);
    throw err;
  }
}
