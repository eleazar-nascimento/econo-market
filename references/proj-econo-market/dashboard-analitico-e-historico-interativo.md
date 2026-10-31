---
topic: "EconoMarket — Dashboard Analítico e Histórico Interativo"
tags:
  - project/econo-market
  - dashboard
  - price-tracker
  - analytics
  - historical-purchases
last_updated: "2026-10-31T15:44:00Z"
---

# 📈 Dashboard Analítico & Histórico Interativo de Compras

Este documento descreve a arquitetura da central de inteligência de compras, permitindo navegar por qualquer mês do ano, comparar períodos flexíveis e rastrear a inflação por produto individual.

---

## 1. Problema Resolvido

Muitos aplicativos de compras limitam-se ao mês atual contra o mês anterior imediato. No entanto, o padrão de consumo familiar precisa responder a perguntas mais amplas:
* *"Quanto eu gastava no meio do ano (Junho/Julho) comparado a agora?"*
* *"O azeite e o café estão subindo constantemente todo mês ou tiveram picos isolados?"*
* *"Qual supermercado teve o carrinho mais barato nos últimos 6 meses?"*
* *"Posso resgatar a compra exata que fiz em Agosto e usá-la como base para hoje?"*

---

## 2. Componentes da Nova Arquitetura

```mermaid
graph TD
    A[Central de Compras] --> B[Navegador de Meses Horizontal]
    A --> C[Dashboard Analítico 6 Meses]
    A --> D[Raio-X de Preços por Produto]
    A --> E[Visualizador de Cupom Fiscal]

    B -->|Seleciona Mês| B1[Lista Ativa ou Histórico Arquivado]
    B1 -->|1 Clique| B2[Clonar para Lista Atual]

    C -->|Barras Interativas| C1[Filtra Mês e Exibe Economia Líquida]
    C -->|Comparador Flexível| C2[Mês A vs Mês B Livre]

    D -->|Seletor de Item| D1[Curva de Preços Jun-Nov]
    D1 --> D2[Maior Preço vs Menor Preço Visto]

    E -->|Toque no Cupom| E1[Tela de Detalhes da Compra]
    E1 --> E2[NFC-e / Itens / EAN / Reutilização]
```

---

## 3. Funcionalidades Implementadas

### 3.1 Navegador de Meses (Carrossel Superior)
* Permite navegar instantaneamente entre **Novembro (Atual), Outubro, Setembro, Agosto, Julho e Junho**.
* Ao selecionar um mês passado: exibe a lista histórica arquivada e o botão de alta utilidade:
  **"Usar estes X itens na lista atual"**.

### 3.2 Gráfico de Barras Interativo (6 Meses)
* Gráfico de barras verticais calculando os gastos totais.
* Cada barra é **tátil e clicável**: ao tocar, destaca o mês, compara a variação e exibe o balanço financeiro daquele período.
* Destaque automático para o **Mês Mais Econômico** e **Média Semestral**.

### 3.3 Raio-X de Preços por Produto (Price Tracker)
* A dona de casa pode selecionar qualquer produto (Arroz, Feijão, Leite, Azeite, Café, etc.).
* Exibe a curva de preços mês a mês ao longo do semestre:
  - Ex: *Azeite: Junho R$ 32,90 $\rightarrow$ Novembro R$ 42,90 (+16.3% no semestre)*.
  - Ex: *Leite: Outubro R$ 5,49 $\rightarrow$ Novembro R$ 4,89 (-10.9% queda de preço)*.
* Aponta o **Menor Preço Visto** e o **Maior Preço Visto** para orientar estoque em casa.

### 3.4 Comparativo Flexível (Mês A vs Mês B)
* Permite comparar o mês atual contra qualquer mês passado (ex: *Novembro vs Agosto* para analisar a inflação do trimestre, ou *Novembro vs Junho* para o semestre).

### 3.5 Tela de Detalhes do Cupom Fiscal (`/purchase-detail`)
* Ao tocar em qualquer nota fiscal no histórico:
  - Nome do supermercado, data, chave de 44 dígitos da NFC-e.
  - Lista completa de produtos com códigos de barras, unidades e valores pagos na época.
  - Botão para clonar a cesta inteira para a lista de compras ativa.

