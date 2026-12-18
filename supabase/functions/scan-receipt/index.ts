// Supabase Edge Function: /functions/v1/scan-receipt
// Protege a GEMINI_API_KEY no servidor e extrai cupons fiscais (foto Base64 ou texto SEFAZ)
// já retornando nomes canônicos limpos para evitar duplicidade entre supermercados.

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

interface ScanReceiptRequest {
  imageBase64?: string;
  mimeType?: string;
  sefazText?: string;
  accessKey?: string;
  knownCanonicalProducts?: string[];
}

const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-flash-latest',
  'gemini-2.0-flash',
];

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          code: 'MISSING_SERVER_SECRET',
          error:
            'GEMINI_API_KEY não configurada em Edge Functions → Secrets no painel do Supabase.',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const body = (await req.json()) as ScanReceiptRequest;
    const isImageMode = Boolean(body.imageBase64 && body.imageBase64.length >= 100);
    const isTextMode = Boolean(body.sefazText && body.sefazText.trim().length >= 20);

    if (!isImageMode && !isTextMode) {
      return new Response(
        JSON.stringify({
          error: 'Envie imageBase64 (foto do cupom) ou sefazText (texto da SEFAZ).',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const knownList = (body.knownCanonicalProducts || []).slice(0, 60);
    const canonicalHint =
      knownList.length > 0
        ? `\nCatálogo canônico já usado pelo usuário (quando o item do cupom for o mesmo produto, use exatamente um destes nomes em "canonicalName"):\n- ${knownList.join('\n- ')}\n`
        : '';

    const parts: Array<Record<string, unknown>> = [];

    if (isImageMode) {
      const prompt = `Você é um extrator contábil de alta precisão para Cupons Fiscais brasileiros (NFC-e, CF-e SAT e Cupom Fiscal).
Leia EXCLUSIVAMENTE os dados reais impressos na imagem enviada. PROIBIDO inventar produtos ou preços.

Regras:
1. Identifique o nome do supermercado ("storeName"), CNPJ se visível ("cnpj") e data ("date" no formato AAAA-MM-DD).
2. Se houver Chave de Acesso de 44 dígitos, extraia em "accessKey" (apenas números).
3. Para cada item comprado:
   - Ignore linhas de "ITEM CANCELADO", "SUBTOTAL", "TROCO" ou impostos.
   - Se houver desconto no item, subtraia do "totalPrice" e ajuste o "unitPrice".
   - "name": descrição fiel impressa na nota.
   - "canonicalName": nome limpo e padronizado sem abreviações de PDV (ex: "CARNE BOV MOIDA 1A KG" -> "Carne Bovina Moída").
   - "barcode": EAN-13 se visível (deixe vazio se for código interno de balança iniciado em 2).
   - "quantity": número decimal.
   - "unit": "KG" ou "UN".
   - "unitPrice": valor unitário real pago.
   - "totalPrice": valor total da linha do item.${canonicalHint}

Retorne APENAS JSON puro no formato:
{
  "storeName": "Nome Real do Mercado",
  "cnpj": "",
  "date": "AAAA-MM-DD",
  "accessKey": "",
  "totalAmount": 0.00,
  "items": [
    {
      "id": "1",
      "name": "Descrição original",
      "canonicalName": "Nome Canônico Limpo",
      "barcode": "",
      "quantity": 1,
      "unit": "UN",
      "unitPrice": 0.00,
      "totalPrice": 0.00
    }
  ]
}`;

      const cleanBase64 = body.imageBase64!
        .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
        .replace(/\s/g, '');

      parts.push({ text: prompt });
      parts.push({
        inlineData: {
          mimeType: body.mimeType || 'image/jpeg',
          data: cleanBase64,
        },
      });
    } else {
      const strippedText = body.sefazText!
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 28000);

      const prompt = `Extraia os dados reais desta Nota Fiscal de Consumidor Eletrônica (NFC-e / SEFAZ) a partir do texto abaixo.${canonicalHint}
Retorne APENAS um JSON puro no formato:
{
  "storeName": "Nome do Supermercado",
  "date": "AAAA-MM-DD",
  "accessKey": "${body.accessKey || ''}",
  "totalAmount": 0.00,
  "items": [
    {
      "id": "1",
      "name": "Nome do Produto",
      "canonicalName": "Nome Canônico Limpo",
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

      parts.push({ text: prompt });
    }

    let lastStatus = 502;
    let lastDetails = '';

    for (const model of GEMINI_MODELS) {
      const geminiResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!geminiResp.ok) {
        lastStatus = geminiResp.status;
        lastDetails = (await geminiResp.text()).slice(0, 240);
        // Se for erro de chave inválida/permissão, não adianta tentar outro modelo
        if (geminiResp.status === 400 || geminiResp.status === 401 || geminiResp.status === 403) {
          break;
        }
        continue;
      }

      const geminiData = await geminiResp.json();
      const rawText =
        geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

      return new Response(rawText, {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({
        error: `Erro ao consultar Gemini (${lastStatus})`,
        details: lastDetails,
      }),
      {
        status: lastStatus === 401 || lastStatus === 403 ? 401 : 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Erro interno no scan-receipt',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
