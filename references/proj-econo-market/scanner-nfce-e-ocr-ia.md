---
topic: "EconoMarket — Escaneamento Híbrido: QR Code NFC-e e OCR por IA"
tags:
  - project/econo-market
  - ocr
  - vision-ai
  - nfce-scanner
  - sefaz
last_updated: "2026-10-31T00:52:00Z"
---

# 📷 Escaneamento Híbrido: NFC-e e OCR com IA

Este documento descreve a arquitetura do scanner de notas fiscais com suporte à **Opção A** (Principal: QR Code) e **Opção B** (Fallback: OCR via IA).

---

## 1. Arquitetura Geral

Ambas as opções convergem para o mesmo modelo de dados unificado antes de gravar no banco:

```
[ Usuário ] 
     │
     ├────► (A) Aponta Câmera pro QR Code da NFC-e
     │          └─► Leitura da URL da SEFAZ ─► Scraping/Parser dos Itens ─┐
     │                                                                   │
     └────► (B) Fotografa o Cupom Físico                                  ├─► [ Objeto Normalizado ]
                └─► Envio da Imagem ─► Gemini Flash Vision ──────────────┘           │
                                                                                     ▼
                                                                        [ Tela de Conferência ]
                                                                        - Edição rápida
                                                                        - Confirmação de itens
                                                                        - Mapeamento com catálogo
                                                                                     │
                                                                                     ▼
                                                                           Salvar no WatermelonDB
```

---

## 2. Opção A: QR Code da NFC-e (SEFAZ Estadual)

### Funcionamento:
1. O usuário aponta o leitor de código de barras (`expo-camera`).
2. O QR Code contém uma URL padrão da SEFAZ do estado (exemplo SP, MG, RJ, RS, etc.).
3. A URL contém os parâmetros da nota (chave de acesso de 44 dígitos, versão, ambiente, data).
4. O parser consulta a URL e extrai a tabela de produtos:
   - Código do produto / GTIN (EAN)
   - Descrição comercial
   - Quantidade e Unidade de medida (UN, KG, CX)
   - Valor unitário
   - Valor total do item
   - Valor total da nota e data da emissão

### Vantagens:
* 100% de precisão numérica (não erra vírgulas nem centavos).
* Instantâneo (leitura de 1 segundo).

---

## 3. Opção B: Foto / OCR Multimodal (Gemini Flash Vision)

### Casos de Uso:
* Cupom térmico com QR Code rasurado ou desbotado.
* Recibos emitidos sem QR Code padrão ou em papel comum.
* Compras em feiras, padarias ou pequenos comércios locais.

### Fluxo Técnico:
1. Usuário clica em **"Tirar foto do cupom"** (`expo-image-picker` ou câmera nativa).
2. A imagem é comprimida e enviada com prompt estruturado:

```typescript
const prompt = `
Você é um extrator de cupons fiscais e recibos de compras de supermercado.
Analise a imagem deste cupom e extraia os itens comprados e os valores no formato JSON exato.

Formato esperado:
{
  "supermercado": "Nome do mercado (se visível)",
  "data": "AAAA-MM-DD",
  "valor_total": 0.00,
  "itens": [
    {
      "nome": "Descrição do produto",
      "quantidade": 1.0,
      "unidade": "UN ou KG",
      "preco_unitario": 0.00,
      "preco_total": 0.00
    }
  ]
}
Retorne estritamente o JSON válido, sem comentários adicionais.
`;
```

---

## 4. Tela de Conferência (UX Essencial)

Nenhum dado é gravado no banco de forma cega sem aprovação da usuária:
1. Lista todos os itens detectados com seus respectivos valores e checkboxes.
2. Badge de aviso se a soma dos itens bater exatamente com o valor total da nota.
3. Permite deletar um item por engano ou corrigir o nome antes de confirmar.
4. Botão final: **"Salvar Compra e Atualizar Histórico"**.

