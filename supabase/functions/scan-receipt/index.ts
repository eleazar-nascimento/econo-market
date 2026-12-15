// Supabase Edge Function: /functions/v1/scan-receipt
// Protege a GEMINI_API_KEY no servidor e retorna itens já com sugestão de Nome Canônico.
// Deploy: supabase functions deploy scan-receipt
// Secret: supabase secrets set GEMINI_API_KEY="AIza..."

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

interface ScanReceiptRequest {
  imageBase64?: string;
  mimeType?: string;
  knownCanonicalProducts?: string[];
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY não configurada nos secrets do Supabase.',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const body = (await req.json()) as ScanReceiptRequest;
    if (!body.imageBase64 || body.imageBase64.length < 100) {
      return new Response(
        JSON.stringify({ error: 'Imagem Base64 inválida ou ausente.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const knownList = (body.knownCanonicalProducts || []).slice(0, 60);
    const canonicalHint =
      knownList.length > 0
        ? `\nCatálogo canônico já usado pelo usuário (use exatamente um destes nomes em "canonicalName" quando o item do cupom for o mesmo produto):\n- ${knownList.join('\n- ')}\n`
        : '';

    const prompt = `Você é um extrator contábil de alta precisão para Cupons Fiscais brasileiros (NFC-e / SAT).
Leia EXCLUSIVAMENTE os itens reais da imagem enviada.
Para cada item, devolva:
- "name": descrição fiel impressa na nota
- "canonicalName": nome limpo e padronizado sem abreviações de PDV (ex: "CARNE BOV MOIDA 1A KG" -> "Carne Bovina Moída")
- "barcode": EAN-13 se visível (deixe vazio se for código de balança iniciado em 2)
- "quantity": número decimal
- "unit": "KG" ou "UN"
- "unitPrice": valor unitário real
- "totalPrice": valor total da linha${canonicalHint}

Retorne APENAS JSON puro no formato:
{
  "storeName": "Nome do Mercado",
  "cnpj": "00000000000000",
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

    const cleanBase64 = body.imageBase64
      .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
      .replace(/\s/g, '');

    const geminiResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: body.mimeType || 'image/jpeg',
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!geminiResp.ok) {
      const errText = await geminiResp.text();
      return new Response(
        JSON.stringify({
          error: `Erro Gemini (${geminiResp.status})`,
          details: errText.slice(0, 200),
        }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const geminiData = await geminiResp.json();
    const rawText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

    return new Response(rawText, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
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
