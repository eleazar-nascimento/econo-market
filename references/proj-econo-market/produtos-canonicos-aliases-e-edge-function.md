---
topic: "EconoMarket — Arquitetura de Produtos Canônicos, Aliases e Supabase Edge Function (/scan-receipt)"
tags:
  - project/econo-market
  - architecture/entity-resolution
  - architecture/supabase
  - ai/gemini-vision
  - database/watermelondb
  - strategy/roadmap
verified_by_reviewer: true
last_updated: "2026-12-14T21:40:00-03:00"
---

# 🧩 Produtos Canônicos, Aliases & Supabase Edge Function (`/scan-receipt`)

> **Objetivo:** Resolver a duplicidade de produtos causados por descrições abreviadas ou diferentes entre supermercados (ex.: `CARNE BOV MOIDA 1A KG` no Mercado A vs. `PATINHO MOIDO RESF KG` no Mercado B) mantendo o app **100% Offline-First** e preparando o terreno para a **publicação segura na Play Store** e o **Waze dos Supermercados**.

---

## 1. O Problema Real nos Cupons Brasileiros

Hoje, o vínculo histórico em [`shoppingStore.ts`](file:///Volumes/crucial-x9/ideias/econo-market/src/store/shoppingStore.ts) depende de **EAN idêntico** ou **nome exato em minúsculas**. Na prática, existem dois cenários distintos:

| Categoria | Exemplo de Cupom | Comportamento do Código de Barras |
| :--- | :--- | :--- |
| **Industrializados** | `ARR T1 CAMIL 5KG` vs. `ARROZ BENEF CAMIL TP1 5KG` | Possuem **EAN-13 universal** (`789...`) na NFC-e (`<cEAN>`), mas em fotos OCR o EAN nem sempre aparece impresso. |
| **Açougue, Padaria e Hortifruti (Pesáveis)** | `CARNE BOV MOIDA 1A KG` vs. `MOIDA BOVINA PATINHO KG` | **Não possuem EAN universal.** Cada mercado imprime uma etiqueta interna de balança começando com **`2`** (`200...`) que varia por rede e embute peso/preço. |

---

## 2. Arquitetura Híbrida em 4 Camadas (Front Offline-First)

A resolução de identidade do produto (*Entity Resolution*) deve rodar em cascata:

### Camada 1 — EAN/GTIN Válido (Determinístico)
- Match exato por `barcode` apenas quando for um código **EAN-8 / EAN-13 / GTIN-14 válido**;
- **Regra obrigatória:** ignorar qualquer código iniciado por **`2`** (prefixo reservado para balança interna de supermercado) como identificador global.

### Camada 2 — Tabela Local de Sinônimos (`product_aliases`)
Adicionar uma nova tabela no WatermelonDB ([`src/database/schema.ts`](file:///Volumes/crucial-x9/ideias/econo-market/src/database/schema.ts)) espelhada no PostgreSQL/Supabase:

```ts
tableSchema({
  name: 'product_aliases',
  columns: [
    { name: 'canonical_product_id', type: 'string', isIndexed: true },
    { name: 'raw_name', type: 'string' },           // Ex: "CARNE BOV MOIDA 1A KG"
    { name: 'normalized_name', type: 'string', isIndexed: true },
    { name: 'store_cnpj', type: 'string', isOptional: true, isIndexed: true },
    { name: 'store_name', type: 'string', isOptional: true },
    { name: 'unit', type: 'string' },               // 'KG' | 'UN'
    { name: 'confidence', type: 'number' },         // 1.0 = confirmado pelo usuário
    { name: 'created_at', type: 'number' },
    { name: 'updated_at', type: 'number' },
  ],
})
```

- Uma vez confirmado o vínculo entre `"CARNE BOV MOIDA 1A KG"` e o produto canônico `"Carne Bovina Moída (KG)"`, todas as compras futuras naquele supermercado fazem match em **0ms e 100% offline**.

### Camada 3 — Normalizador Determinístico de PDV + Similaridade Local
1. **Limpeza:** `lowercase`, remoção de acentos, pontuação e códigos numéricos soltos;
2. **Dicionário de abreviações de cupom fiscal:**
   - `BOV` → `bovina`, `MOID` → `moida`, `RESF` → `resfriada`, `CONG` → `congelada`, `TP1`/`T1` → `tipo 1`, `INT` → `integral`, `LT` → `leite`, `DET` → `detergente`, `LIQ` → `liquido`, `PCT` → `pacote`;
3. **Filtro por unidade base:** só compara itens com a mesma unidade (`KG` com `KG`, `UN` com `UN`);
4. **Similaridade de tokens (Jaccard / Dice):**
   - Score `>= 0.85`: sugere vínculo automático;
   - Score entre `0.55` e `0.84`: exibe sugestão para confirmação de 1 toque na tela de conferência.

### Camada 4 — Confirmação com 1 Toque na Tela de Revisão (`scan-review.tsx`)
Na [`app/scan-review.tsx`](file:///Volumes/crucial-x9/ideias/econo-market/app/scan-review.tsx), itens com match sugerido exibem um chip leve:
- *"Vincular a **Carne Bovina Moída**?"* `[Confirmar]` `[Manter separado]`
- Ao confirmar, salva imediatamente na `product_aliases` e já puxa o `previousPrice` real do produto canônico para o comparativo mês a mês.

---

## 3. Supabase Edge Function (`/scan-receipt`) — Produção & Escala

Antes da publicação na Google Play Store, a chamada direta ao Gemini em [`src/services/geminiOcrService.ts`](file:///Volumes/crucial-x9/ideias/econo-market/src/services/geminiOcrService.ts) deve migrar para uma **Supabase Edge Function** (Deno/TypeScript):

```mermaid
sequenceDiagram
    participant App as App Mobile (Expo)
    participant Edge as Edge Function (/scan-receipt)
    participant DB as Supabase PostgreSQL
    participant Gemini as Gemini Flash API

    App->>Edge: POST /scan-receipt (imagem Base64 ou texto SEFAZ + lista compacta de produtos canônicos do usuário)
    Edge->>DB: Valida JWT + cota do plano (Free/Pro) + busca global_product_aliases pelo CNPJ
    Edge->>Gemini: Extrai itens da nota + pede canonicalName e suggestedCanonicalId na mesma chamada
    Gemini-->>Edge: JSON estruturado com rawName, canonicalName, unit, unitPrice, totalPrice
    Edge->>DB: Registra observação de preço (para o Waze dos Supermercados) e novos aliases
    Edge-->>App: Retorna ScannedInvoiceResult pronto para ScanReview
```

### Benefícios da Edge Function Única
1. **Segurança da chave `GEMINI_API_KEY`:** a chave nunca entra no `.aab`/`.ipa` publicado na Play Store ou App Store.
2. **Enriquecimento canônico com latência zero extra:** a mesma chamada ao Gemini que faz o OCR do cupom já retorna o nome limpo padronizado (`canonicalName`) e sugere qual produto existente do catálogo do usuário corresponde ao item.
3. **Catálogo Coletivo por CNPJ (`global_product_aliases`):**
   - Quando o **Usuário 1** vincula `"CARNE BOV MOIDA 1A"` no CNPJ do Supermercado X → `"Carne Bovina Moída"`, o banco global aprende esse mapeamento;
   - Os **próximos usuários** que escanearem notas daquele mesmo supermercado recebem o produto unificado automaticamente, alimentando a base de preços do [`roadmap-waze-dos-supermercados.md`](file:///Volumes/crucial-x9/ideias/econo-market/references/proj-econo-market/roadmap-waze-dos-supermercados.md).
4. **Controle de cotas Freemium / Pro:** valida no servidor quantas leituras por foto com IA o usuário já usou no mês (ex.: 3/mês no Free, ilimitado no Pro) mantendo o QR Code NFC-e ilimitado.

---

## 4. Plano de Implementação Futura (Checklist)

- [ ] **Etapa A (Front Offline-First):** Criar `src/services/productNormalizer.ts` (dicionário de abreviações + ignorar EAN `2*` + score Jaccard) e adicionar `product_aliases` no WatermelonDB e `shoppingStore`.
- [ ] **Etapa B (UX de Vínculo):** Adicionar chip *"Vincular a produto existente?"* em [`app/scan-review.tsx`](file:///Volumes/crucial-x9/ideias/econo-market/app/scan-review.tsx).
- [ ] **Etapa C (Pré-Play Store — Backend):** Criar projeto Supabase, subir a Edge Function `/scan-receipt` com `GEMINI_API_KEY` em secret e remover `DEFAULT_FALLBACK_KEY` de [`geminiOcrService.ts`](file:///Volumes/crucial-x9/ideias/econo-market/src/services/geminiOcrService.ts).
- [ ] **Etapa D (Escala):** Ativar sincronização de `global_product_aliases` por `store_cnpj` para alimentar o comparador regional de cestas.
