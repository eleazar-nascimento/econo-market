---
topic: "EconoMarket — Regras de Negócio e Comparativo de Preços"
tags:
  - project/econo-market
  - business-rules
  - pricing-engine
  - calculations
last_updated: "2026-10-31T00:52:00Z"
---

# 📊 Regras de Negócio: Comparativo de Preços e Listas Recorrentes

Este documento especifica a lógica do motor de cálculo de preços, histórico mensal e ciclo de vida da lista de compras da dona de casa.

---

## 1. O Ciclo de Vida da Lista Mensal

Uma dona de casa costuma repetir 70% a 90% dos itens da compra básica todo mês (arroz, feijão, café, óleo, leite, produtos de limpeza, carnes, etc.).

### Estados da Lista de Compras:
1. **Planejamento (`draft`):**
   - A usuária monta a lista em casa ou clica em **"Clonar compra do mês anterior"**.
   - O app já pré-carrega os últimos preços conhecidos de cada item para ela ter uma estimativa do gasto total antes de sair de casa.
2. **Em Compras (`shopping`):**
   - Modo focado com tela cheia e checkboxes grandes.
   - Conforme ela coloca no carrinho, marca o check.
   - Ela pode atualizar o preço caso perceba que o produto está diferente da estimativa.
3. **Concluída (`completed`):**
   - A compra é finalizada manualmente ou via **Escaneamento de Nota Fiscal**.
   - Os preços pagos alimentam o histórico do produto e fecham o balanço do mês.

---

## 2. Motor de Comparação Mês Atual vs. Mês Anterior

### 2.1 Comparativo do Carrinho Geral
Para o mês $M$ e o mês anterior $M-1$:

$$\Delta_{\text{total}} = \text{Total}(M) - \text{Total}(M-1)$$
$$\%_{\text{variação}} = \left( \frac{\text{Total}(M) - \text{Total}(M-1)}{\text{Total}(M-1)} \right) \times 100$$

* Se $\%_{\text{variação}} < 0$: **Badge Verde (Economia)** — Ex: *"Você gastou 8.4% a menos este mês!"*
* Se $\%_{\text{variação}} > 0$: **Badge Vermelho (Aumento de Custo)** — Ex: *"Gastos 5.2% maiores que no mês passado"*.

### 2.2 Comparativo Item a Item (Detecção de Inflação Doméstica)
Para cada produto na compra atual:
1. Buscar o registro de preço mais recente daquele produto no mês anterior.
2. Calcular a variação do preço unitário:
   $$\Delta_{\text{item}} = P_{\text{atual}} - P_{\text{anterior}}$$
   $$\%_{\text{item}} = \left( \frac{P_{\text{atual}} - P_{\text{anterior}}}{P_{\text{anterior}}} \right) \times 100$$

### Categorização dos Itens na UI:
* 🟢 **Mais Barato / Promoção:** $\%_{\text{item}} \le -3\%$
  - Ex: *Leite Integral: R$ 4,39 (-12% vs mês passado)*
* 🔴 **Ficou Mais Caro / Inflação:** $\%_{\text{item}} \ge +3\%$
  - Ex: *Azeite de Oliva: R$ 38,90 (+18% vs mês passado)*
* ⚪ **Estável:** Entre $-3\%$ e $+3\%$.
* 🆕 **Item Novo:** Não comprado no mês anterior.

---

## 3. Normalização de Nomes e Produtos

Para evitar duplicações causadas por descrições abreviadas de cupons fiscais (ex: `LT INT PIRACANJUBA 1L` vs `Leite Integral Piracanjuba`):
1. **Chave de Comparação (Barcode / EAN / GTIN):**
   - Quando disponível na NFC-e (campo `<cEAN>`), o código de barras é o identificador único perfeito.
2. **Nome Canônico + Sinônimos:**
   - O usuário pode associar uma descrição de cupom a um produto do seu catálogo pessoal com 1 clique na tela de conferência.

