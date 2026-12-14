---
topic: "EconoMarket — Roadmap de Médio Prazo: 'Onde Minha Lista Sai Mais Barata Hoje' (Waze dos Supermercados)"
tags:
  - project/econo-market
  - strategy/roadmap
  - monetization/crowdsourcing
  - architecture/postgis
  - ai/entity-resolution
verified_by_reviewer: true
last_updated: "2026-12-14T15:02:00-03:00"
---

# 📍 Roadmap de Médio Prazo: O "Waze dos Supermercados"

> **Visão de Produto (Passo 3 de Monetização & Escala):** Transformar as leituras recorrentes de notas fiscais (NFC-e e OCR IA) em uma rede colaborativa hiperlocal capaz de responder, antes da pessoa sair de casa: **"Em qual supermercado perto de mim a minha lista de hoje sai mais barata?"**

---

## 1. Como o Motor Colaborativo Funciona

Toda leitura de **QR Code de NFC-e** (oferecida gratuitamente e de forma ilimitada no app) extrai dados públicos da nota fiscal de varejo sem expor dados pessoais do consumidor:

1. **Identificação Geográfica da Loja:**
   - `CNPJ`, `Razão Social / Nome Fantasia` e `Endereço / CEP` do supermercado emissor.
   - Geocodificação automática no backend (**Supabase PostgreSQL + PostGIS**) convertendo o endereço da loja em coordenadas `geography(Point, 4326)`.
2. **Registro Atômico de Preço Praticado (`price_observations`):**
   - `canonical_product_id` + `ean_gtin` (quando produto industrializado);
   - `unit_price` real pago no caixa (já considerando descontos de item na nota);
   - `unit` (`UN` ou `KG`);
   - `observed_at` (data e hora exatas da emissão da NFC-e).

---

## 2. Pré-Requisito Técnico: Normalização Canônica de Produtos (*Entity Resolution*)

Para comparar a cesta entre o **Mercado A** e o **Atacadão B**, o sistema precisa saber que descrições diferentes representam o mesmo item:

| Tipo de Produto | Exemplo Mercado A | Exemplo Mercado B | Estratégia de Unificação |
| :--- | :--- | :--- | :--- |
| **Industrializado com EAN** | `ARR T1 CAMIL 5KG` (`7896006711124`) | `ARROZ BENEF CAMIL TP1 5KG` (`7896006711124`) | Match exato via `EAN-13` (ignorando prefixo `2` de balança interna) |
| **Açougue / Pesáveis / Feira** | `CARNE BOV MOIDA 1A KG` | `MOIDA BOVINA PATINHO RESF KG` | **Produto Canônico** (`Carne Bovina Moída - KG`) + Tabela `product_aliases` por CNPJ + sugestão via Gemini Flash |

---

## 3. Algoritmo: "Onde Minha Lista Sai Mais Barata Hoje?"

Quando o usuário está com sua lista ativa montada (ex.: 22 itens) e toca em **"Comparar Mercados Próximos"**:

1. **Filtro Espacial (PostGIS):** Busca supermercados com notas registradas num raio configurável (`3 km`, `5 km` ou `10 km` via `ST_DWithin`).
2. **Janela de Frescor de Preço:**
   - Prioridade máxima: preços observados nas **últimas 48h a 7 dias**;
   - Fallback com peso menor: preços entre **8 e 21 dias**, sinalizando nível de confiança.
3. **Cobertura da Cesta & Estimativa Justa:**
   - Calcula o custo total da lista multiplicando `target_quantity × latest_store_price` de cada item;
   - Exibe o **Índice de Cobertura** (ex.: *"20 de 22 itens confirmados nesta semana"*). Para itens faltantes naquele mercado específico, aplica a média regional para não distorcer o ranking a favor de mercados com menos itens mapeados.
4. **Ranking Visual de Economia:**
   - Mostra o **Top 3 Supermercados**, destacando:
     - **Mais Barato Total** (ex.: *Atacadão a 2,4 km — R$ 274,80 • Economia de R$ 38,50*);
     - **Opção de Compra Dividida (Opcional Pro):** *"Compre carnes/hortifruti no Mercado X e mercearia/limpeza no Atacadão Y para economizar R$ 54,00"*.

---

## 4. Estratégia para Vencer o "Cold Start" (Início sem Massa Crítica)

1. **Fase Local Individual (1 Usuário já tem valor):**
   - Mesmo antes de ter milhares de usuários no mesmo bairro, o comparador já cruza os **2 ou 3 mercados onde o próprio usuário costuma comprar** ao longo dos meses.
2. **Gatilho "Contribua & Desbloqueie" (Plano Free vs. Pro):**
   - **Usuário Free:** Escaneia notas gratuitamente (alimentando a base local) e vê um preview (*"Há um mercado a 1,8 km onde sua cesta está R$ 31 mais barata"*).
   - **Assinante EconoMarket Pro / Família (`R$ 9,90/mês`):** Acesso completo ao ranking nominal dos mercados, mapa de preços por item, alertas de queda de preço na região e lista compartilhada em tempo real.
3. **Expansão B2B Futura (Retail Media & Cashback Comprovado):**
   - Marcas e redes regionais podem patrocinar cashback direto em itens genéricos da lista (ex.: *"R$ 3,00 de volta comprando Café Marca X"*), validado automaticamente pela chave de 44 dígitos da NFC-e na SEFAZ.
