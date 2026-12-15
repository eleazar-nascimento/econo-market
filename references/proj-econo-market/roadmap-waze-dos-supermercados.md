---
topic: "EconoMarket — Roadmap de Médio Prazo: 'Onde Minha Lista Sai Mais Barata Hoje' (Waze dos Supermercados)"
tags:
  - project/econo-market
  - strategy/roadmap
  - monetization/crowdsourcing
  - architecture/postgis
  - ai/entity-resolution
verified_by_reviewer: true
last_updated: "2026-12-14T21:55:00-03:00"
---

# 📍 Roadmap de Médio Prazo: O "Waze dos Supermercados"

> **Visão de Produto (Passo 3 de Monetização & Escala):** Transformar as leituras recorrentes de notas fiscais (NFC-e e OCR IA) em um motor colaborativo **automático e anônimo** capaz de responder, antes da pessoa sair de casa: **"Em qual supermercado perto de mim a minha lista de hoje sai mais barata?"**

---

## 1. O que É (e o que NÃO É) o "Waze dos Supermercados"

- ❌ **NÃO é um blog, fórum, rede social ou mural de comentários.** Ninguém precisa escrever posts, digitar preços na mão ou moderar comentários.
- ✅ **É telemetria passiva e anônima de notas fiscais — exatamente como o Waze faz com o GPS:**
  - No Waze, você dirige normalmente e o app mede a velocidade da rua automaticamente para ajudar quem vem atrás.
  - No EconoMarket, você **escaneia sua nota fiscal normalmente** para controlar seus próprios gastos do mês; em segundo plano (sem CPF e sem dados pessoais), os preços públicos daquela nota atualizam o banco de preços daquele supermercado para a região.
- **Resultado para o usuário:** Uma tela limpa e objetiva acessada direto da Lista de Compras (**`📍 Onde minha lista sai mais barata hoje?`**), mostrando o ranking dos supermercados próximos com o valor total estimado da sua lista.

---

## 2. Como o Motor Colaborativo Funciona

Toda leitura de **QR Code de NFC-e** (oferecida gratuitamente e de forma ilimitada no app) extrai dados públicos da nota fiscal de varejo sem expor dados pessoais do consumidor:

1. **Identificação Geográfica da Loja (`stores`):**
   - `CNPJ`, `Razão Social / Nome Fantasia` e `Endereço / CEP` do supermercado emissor.
   - Geocodificação automática **1 única vez por CNPJ** no backend (**Supabase PostgreSQL + PostGIS**), salvando `geography(Point, 4326)` em cache permanente.
2. **Registro Atômico de Preço Praticado (`price_observations`):**
   - `canonical_product_id` + `ean_gtin` (quando produto industrializado);
   - `unit_price` real pago no caixa (já considerando descontos de item na nota);
   - `unit` (`UN` ou `KG`);
   - `observed_at` (data e hora exatas da emissão da NFC-e).

---

## 3. Pré-Requisito Técnico: Normalização Canônica de Produtos (*Entity Resolution*)

Detalhado em [[produtos-canonicos-aliases-e-edge-function]]. Para comparar a cesta entre o **Mercado A** e o **Atacadão B**, o sistema precisa saber que descrições diferentes representam o mesmo item:

| Tipo de Produto | Exemplo Mercado A | Exemplo Mercado B | Estratégia de Unificação |
| :--- | :--- | :--- | :--- |
| **Industrializado com EAN** | `ARR T1 CAMIL 5KG` (`7896006711124`) | `ARROZ BENEF CAMIL TP1 5KG` (`7896006711124`) | Match exato via `EAN-13` (ignorando prefixo `2` de balança interna) |
| **Açougue / Pesáveis / Feira** | `CARNE BOV MOIDA 1A KG` | `MOIDA BOVINA PATINHO RESF KG` | **Produto Canônico** (`Carne Bovina Moída - KG`) + Tabela `global_product_aliases` por CNPJ + sugestão via Edge Function Gemini |

---

## 4. Regras Matemáticas do Algoritmo ("Simulador de Cesta")

Quando o usuário toca em **"Onde minha lista sai mais barata hoje?"** (ex.: lista com 20 itens):

1. **Filtro Espacial (PostGIS):**
   - Busca supermercados com notas registradas num raio configurável (`3 km`, `5 km` ou `10 km`) usando `ST_DWithin`.
2. **Janela de Frescor (*Time Decay*):**
   - **Últimas 48h:** peso máximo + selo verde (*"Visto hoje / ontem"*);
   - **3 a 14 dias:** válido com selo neutro (*"Visto há X dias"*);
   - **Mais de 21 dias:** descartado do ranking de "hoje".
3. **Proteção contra Cesta Incompleta (Cobertura Justa):**
   - Se o Mercado A tem preço de `18/20` itens (`R$ 210`) e o Mercado B só tem `6/20` itens (`R$ 72`), o Mercado B **não pode vencer** somando só 6 itens.
   - **Regra:** preencher itens faltantes com a **mediana regional da semana** apenas para fins de comparação justa e exibir sempre o **Selo de Cobertura** (*"18 de 20 itens confirmados • Alta confiança"* vs *"6 de 20 itens • Dados parciais"*).
4. **Proteção contra *Outliers* (Erros de OCR / Caixa Fechada):**
   - Quando houver múltiplas notas do mesmo item/loja na semana, usar **mediana** (nunca média simples);
   - Descartar leituras que fujam mais de `±60%` da mediana recente daquele produto.

---

## 5. Experiência de Tela (UX)

Em vez de um mapa poluído, uma lista ranqueada direta e escaneável (estilo comparador de voos/corridas):

- **🥇 1º Lugar — Atacadão (2,4 km):** `R$ 274,80` • **Economia de R$ 38,50** • *"19/22 itens vistos nas últimas 48h"*
- **🥈 2º Lugar — Mercado do Bairro (0,9 km):** `R$ 291,20` • *"Mais perto de você (+R$ 16,40)"*
- **🥉 3º Lugar — Hipermercado X (3,8 km):** `R$ 313,30` • *"20/22 itens confirmados"*
- **Compra Inteligente Dividida (Recurso Pro):** *"Comprando açougue/hortifruti no Mercado B e mercearia/limpeza no Atacadão A você economiza mais R$ 22"* (só sugerir quando o ganho líquido compensar o deslocamento).
- **Alertas de Queda (*Waze Alerts*):** Push opcional quando um item recorrente da lista do usuário cai significativamente perto dele (*"Azeite Extra Virgem caiu para R$ 32,90 a 1,4 km de você — R$ 10 abaixo do mês passado"*).

---

## 6. Estratégia em 3 Níveis para Vencer o *Cold Start*

1. **Nível 1 — Radar Pessoal (1 usuário já tem valor):**
   - Mesmo sem nenhum outro usuário no bairro, o app já cruza os **2 ou 3 mercados onde o próprio usuário escaneou notas** nos últimos 60 dias.
2. **Nível 2 — Lançamento Hiperlocal:**
   - Focar tração inicial em **1 cidade ou 2–3 bairros** (grupos de condomínio, amigos, família). Com **30 a 50 famílias ativas** escaneando 1 nota/semana no mesmo bairro, os mercados locais já ficam atualizados continuamente.
3. **Nível 3 — Gamificação "Ative seu Bairro" & Monetização:**
   - Em bairros com poucos dados, exibir barra de progresso: *"Faltam 3 notas de mercados na sua região para ativar o Radar Coletivo — escaneie sua próxima compra e ganhe 15 dias Pro"*.
   - **Plano Free:** QR Code ilimitado (alimenta a rede) + preview (*"Há um mercado a 1,8 km onde sua lista está R$ 31 mais barata"*).
   - **Plano Pro / Família (`R$ 9,90/mês`):** Ranking nominal completo, mapa de preços por item, compra dividida, alertas de queda e lista compartilhada em tempo real.
   - **Expansão B2B Futura:** Cashback patrocinado por marcas/redes direto na lista, validado pela chave de 44 dígitos da NFC-e na SEFAZ.

---

## 7. Modelagem SQL de Referência (Supabase + PostGIS)

```sql
-- 1. Supermercados (geocodificados 1 única vez por CNPJ)
create table stores (
  cnpj text primary key,
  trade_name text not null,
  address text,
  cep text,
  location geography(Point, 4326),
  created_at timestamptz default now()
);
create index stores_location_idx on stores using gist (location);

-- 2. Produtos Canônicos Globais
create table canonical_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  unit text not null check (unit in ('UN', 'KG')),
  ean_gtin text unique,
  created_at timestamptz default now()
);

-- 3. Aliases Aprendidos por Supermercado
create table global_product_aliases (
  id uuid primary key default gen_random_uuid(),
  store_cnpj text references stores(cnpj),
  normalized_raw_name text not null,
  canonical_product_id uuid references canonical_products(id),
  confirmations_count int default 1,
  unique (store_cnpj, normalized_raw_name)
);

-- 4. Observações Anônimas de Preço (alimentadas por NFC-e / OCR)
create table price_observations (
  id bigserial primary key,
  store_cnpj text references stores(cnpj) not null,
  canonical_product_id uuid references canonical_products(id) not null,
  unit_price numeric(10, 2) not null,
  observed_at timestamptz not null default now(),
  source text not null check (source in ('qr_nfce', 'ocr_photo'))
);
create index price_obs_lookup_idx
  on price_observations (store_cnpj, canonical_product_id, observed_at desc);

-- RPC futura: simulate_basket_nearby(user_lat, user_lng, radius_km, items_json)
-- Retorna Top N lojas com total estimado, economia vs lista atual, cobertura (ex: 18/20) e frescor.
```
