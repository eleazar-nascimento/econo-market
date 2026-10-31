---
topic: "EconoMarket — Estratégia de Monetização, Arquitetura de IA em Produção e Backend (Supabase vs. MongoDB)"
tags:
  - project/econo-market
  - business/monetization
  - architecture/supabase
  - ai/gemini-vision
  - sync/watermelondb
  - strategy/roadmap
verified_by_reviewer: true
last_updated: "2026-10-31T16:59:00-03:00"
---

# 💰 EconoMarket — Monetização, IA em Produção e Backend (Documento de Decisão)

> Este documento consolida as diretrizes estratégicas e arquiteturais para a evolução do **EconoMarket** de um MVP Offline-First para um produto comercial escalável na App Store e Google Play.

---

## 1. Decisão de Backend & Banco em Nuvem: Supabase vs. MongoDB

### Recomendação Principal: **Supabase (PostgreSQL)**

| Critério | Supabase (PostgreSQL) | MongoDB Atlas | Veredito para o EconoMarket |
| :--- | :--- | :--- | :--- |
| **Sync com WatermelonDB** | RPCs nativas (`pull_changes` / `push_changes`) baseadas em `updated_at` e transações ACID | Requer camada intermediária customizada para traduzir coleções em tabelas relacionais SQLite | **Supabase vence** — mesma modelagem relacional do [`schema.ts`](file:///Volumes/crucial-x9/ideias/econo-market/src/database/schema.ts) |
| **Consultas Analíticas de Preço** | `GROUP BY`, Window Functions (`LAG`, `AVG`) e `PostGIS` para raio geográfico | Aggregation Pipelines complexas e mais custosas para cruzamento multi-mês | **Supabase vence** — ideal para o Dashboard de 6-24 meses e Raio-X de Produto |
| **Modo Família em Tempo Real** | **Supabase Realtime** nativo por canal/lista compartilhada | Requer Change Streams + WebSockets dedicados | **Supabase vence** — casal marcando itens juntos no mercado em tempo real |
| **Autenticação & Segurança** | **Supabase Auth** (Google, Apple, Magic Link, Anonymous) + Row Level Security (RLS) | Requer serviço externo de Auth (Clerk, Auth0, Firebase Auth) | **Supabase vence** — tudo unificado na mesma plataforma |
| **Proxy Seguro para IA** | **Supabase Edge Functions** (Deno/TypeScript) integradas ao JWT do usuário | Requer backend separado (Vercel Functions / AWS Lambda) | **Supabase vence** — protege a chave do Gemini e controla cotas no mesmo lugar |

### Estratégia de Login sem Fricção ("Progressive Onboarding")
Donas de casa e compradores recorrentes costumam abandonar aplicativos que exigem cadastro longo antes do primeiro uso.
1. **Acesso Imediato (100% Local / Anonymous Auth)**: O usuário baixa o app e já monta sua primeira lista ou escaneia sua primeira nota sem precisar criar senha.
2. **Gatilho de Conversão para Conta (Google / Apple / Magic Link)**: O login só é solicitado quando o usuário deseja:
   - Ativar o **Backup Automático na Nuvem** (para não perder o histórico de meses se trocar de aparelho);
   - Convidar alguém da casa para a **Lista Compartilhada em Tempo Real (Modo Família)**;
   - Assinar o **Plano EconoMarket Pro**.

---

## 2. Arquitetura de IA em Produção (Segurança, Custos e Novas Features)

### A. Proteção da Chave `GEMINI_API_KEY` via Supabase Edge Functions
No MVP de desenvolvimento ([`src/services/geminiOcrService.ts`](file:///Volumes/crucial-x9/ideias/econo-market/src/services/geminiOcrService.ts)), a chamada ao **Gemini 2.5 Flash** pode usar variável de ambiente local. **Em produção nas lojas, a chave nunca deve ficar no binário do app.**

```mermaid
sequenceDiagram
    participant App as App Mobile (Expo)
    participant Edge as Supabase Edge Function (/scan-receipt)
    participant DB as Supabase PostgreSQL (Quotas & Catalog)
    participant Gemini as Google Gemini 2.5 Flash API

    App->>App: Comprime foto do cupom (JPEG ~100KB)
    App->>Edge: POST /scan-receipt (Imagem Base64 + JWT Auth)
    Edge->>DB: Verifica plano (Free: máx 2 fotos/mês | Pro: Ilimitado)
    alt Cota disponível
        Edge->>Gemini: Envia imagem + Prompt Estruturado JSON
        Gemini-->>Edge: Retorna itens, quantidades, preços e estabelecimento
        Edge->>DB: Normaliza nomes de produtos e registra uso da cota
        Edge-->>App: Retorna JSON estruturado para a tela ScanReview
    else Cota excedida no Plano Free
        Edge-->>App: HTTP 402 (Sugere usar QR Code gratuito ou assinar Pro)
    end
```

- **Custo estimado de IA**: O modelo **Gemini 2.5 Flash** custa aproximadamente **US$ 0,00015 por cupom fiscal** (~R$ 0,0008 por leitura). Mesmo que um assinante Pro escaneie 30 cupons por mês por foto, o custo de IA será inferior a **R$ 0,03/mês por usuário**, garantindo margem superior a 95%.

### B. 3 Evoluções de IA de Alto Valor
1. **Normalização Inteligente de Produtos (*Entity Resolution*)**:
   - Notas fiscais trazem descrições abreviadas diferentes em cada rede (ex: `"ARR T1 CAMIL 5KG"` no Mercado A vs. `"ARROZ BENEF CAMIL TP1 5KG"` no Atacadão B).
   - A IA mapeia ambas as descrições para o mesmo produto canônico (`Arroz Tipo 1 Camil 5kg`), mantendo a linha do tempo do **Raio-X de Preço** contínua.
2. **Consultor de Substituição de Marca no Corredor**:
   - Quando um item da lista sobe mais de 10% (ex: Azeite `+16,3%`), a IA sugere marcas equivalentes que estão em queda ou estáveis nos mercados da região.
3. **Montador de Lista por Voz ou Receita**:
   - O usuário dita os itens que faltam na despensa ou informa um prato (*"Churrasco para 8 pessoas"* / *"Almoço de domingo"*) e o Gemini preenche a lista já com os últimos preços reais pagos pelo usuário.

---

## 3. Modelos de Monetização (3 Fontes de Receita)

### Fonte 1: Assinatura B2C Freemium — **"EconoMarket Família / Pro"**
- **Preço sugerido**: `R$ 9,90 / mês` ou `R$ 79,90 / ano` (com 7 dias de teste grátis).
- **Proposta de Valor**: *"Custa R$ 9,90/mês e ajuda sua família a economizar mais de R$ 120/mês fugindo da inflação silenciosa."*

| Funcionalidade | Plano Grátis (Atração & Rede) | Plano Pro / Família (`R$ 9,90/mês`) |
| :--- | :--- | :--- |
| **Lista de Compras Offline & Calculadora de Carrinho** | ✅ Ilimitado | ✅ Ilimitado |
| **Scanner QR Code NFC-e (SEFAZ)** | ✅ **Ilimitado** *(alimenta a base de preços!)* | ✅ **Ilimitado** |
| **Scanner de Foto com IA (Gemini Vision)** | ⚠️ Até 2 cupons/mês (degustação) | ✅ **Ilimitado** (feiras, açougues, cupons rasurados) |
| **Comparativo de Preços** | Apenas Mês Atual vs. Mês Anterior | ✅ **Comparativo Livre** entre quaisquer meses do histórico |
| **Dashboard Analítico & Raio-X por Produto** | Visão resumida (últimos 2 meses) | ✅ **Histórico Completo (6, 12, 24 meses)** + Curva por Produto |
| **Modo Família em Tempo Real (Lista Compartilhada)** | ❌ Individual no aparelho | ✅ **Até 4 membros da família** sincronizados ao vivo |
| **Backup em Nuvem & Exportação (PDF/CSV)** | ❌ Local | ✅ Incluso |

---

### Fonte 2: Inteligência Coletiva de Preços — O "Waze dos Supermercados"
- Cada leitura de **QR Code NFC-e** (mesmo feita por usuários do plano gratuito) contém dados públicos oficiais da nota:
  - **CNPJ, Nome Fantasia e Endereço/CEP do Supermercado**;
  - **Código de Barras (`EAN / GTIN`)** de cada produto;
  - **Preço unitário e data/hora exata da venda**.
- Com o efeito de rede local, o app passa a oferecer o **"Simulador de Cesta por Supermercado"**:
  - Antes de sair de casa, o usuário vê quanto sua lista de 25 itens custaria hoje nos 3 supermercados mais próximos do seu bairro com base nas notas escaneadas pela comunidade nas últimas 48h.

---

### Fonte 3: Retail Media & Cashback na Lista (B2B)
- A lista de compras é o ponto de maior intenção de compra do varejo alimentar.
- **Ofertas Patrocinadas Não-Intrusivas / Cashback**:
  - Quando a dona de casa adiciona `"Café 500g"` ou `"Sabão Líquido"` na lista, indústrias (marcas CPG) ou supermercados parceiros podem oferecer um cupom de cashback (*"R$ 2,50 de volta ao comprar a marca X e escanear a NFC-e no EconoMarket"*).
  - O EconoMarket recebe uma comissão por cupom resgatado (*Cost Per Acquisition* comprovado via NFC-e!).

---

## 4. Qualidade, Testes Automatizados e Pipeline CI

O projeto já conta com uma estrutura de verificação contínua configurada:
- **Testes Unitários, Store & Guardrails React 19 (`npm test`)**:
  - [`tests/pricingService.test.ts`](file:///Volumes/crucial-x9/ideias/econo-market/tests/pricingService.test.ts)
  - [`tests/nfceParser.test.ts`](file:///Volumes/crucial-x9/ideias/econo-market/tests/nfceParser.test.ts)
  - [`tests/shoppingStore.test.ts`](file:///Volumes/crucial-x9/ideias/econo-market/tests/shoppingStore.test.ts)
  - [`tests/uiIntegrity.test.ts`](file:///Volumes/crucial-x9/ideias/econo-market/tests/uiIntegrity.test.ts)
- **Testes End-to-End (`npm run test:e2e`, Maestro & Playwright)**:
  - [`tests/e2eUserJourneys.test.ts`](file:///Volumes/crucial-x9/ideias/econo-market/tests/e2eUserJourneys.test.ts)
  - Fluxos Mobile Nativo em [`.maestro/`](file:///Volumes/crucial-x9/ideias/econo-market/.maestro/config.yaml) (`npm run test:maestro`)
  - Especificação Web/Viewport em [`e2e/econo-market.spec.ts`](file:///Volumes/crucial-x9/ideias/econo-market/e2e/econo-market.spec.ts)
- **Pipeline Completa (`npm run verify`)**:
  - [`scripts/verify-pipeline.mjs`](file:///Volumes/crucial-x9/ideias/econo-market/scripts/verify-pipeline.mjs) e GitHub Actions em [`.github/workflows/ci.yml`](file:///Volumes/crucial-x9/ideias/econo-market/.github/workflows/ci.yml).

