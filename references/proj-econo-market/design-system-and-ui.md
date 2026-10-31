---
topic: "EconoMarket — Design System Autoral: Fresh Market & Smart Saver"
tags:
  - project/econo-market
  - design-system
  - ui-ux
  - fresh-market
  - thumb-first
last_updated: "2026-10-31T01:34:00Z"
---

# 🥦 Design System Autoral: Fresh Market & Smart Saver

Este documento detalha a identidade visual 100% original concebida especificamente para o universo de **compras de supermercado, feira e gestão financeira doméstica**.

---

## 1. Por que um Design Autoral para Supermercado?

Diferente de aplicativos utilitários ou voltados a viagens, o uso de um app de lista de compras ocorre em um ambiente com desafios físicos específicos:
1. **Iluminação Fluorescente Extrema:** Lâmpadas tubulares brancas de teto causam reflexos intensos em telas escuras. O fundo **Light Fresh (`#F8FAFC`)** garante contraste nítido e conforto visual em qualquer corredor de supermercado.
2. **Uso com Uma Mão Só (The Thumb Zone):** Carrinho pesado empurrado com uma mão, celular na outra. Todas as ações primárias (adicionar, escanear, conferir totais) residem na metade inferior da tela.
3. **Semiótica Alimentar & Financeira:** 
   - **Verde Esmeralda (`#059669`):** Alimentos frescos, hortifruti, aprovação e economia no bolso.
   - **Vermelho Coral (`#DC2626`):** Alerta rápido de itens inflacionados para que a dona de casa pondere substituições imediatas.
   - **Âmbar (`#D97706`):** Atenção / itens novos sem histórico anterior.

---

## 2. Paleta de Cores e Tokens

| Token | Hex | Significado & Aplicação |
| :--- | :--- | :--- |
| `market.canvas` | `#F8FAFC` | Fundo principal da aplicação (Slate 50), agradável e sem ofuscamento |
| `market.card` | `#FFFFFF` | Cartões brancos com sombras suaves de elevação |
| `market.border` | `#E2E8F0` | Linhas delimitadoras sutis e organizadas |
| `brand.600` | `#059669` | Verde supermercado de ação principal e botões primários |
| `savings.bg` | `#ECFDF5` | Fundo de badge de produto que baixou de preço |
| `savings.text`| `#059669` | Texto da porcentagem de desconto (-X%) |
| `inflation.bg`| `#FEF2F2` | Fundo de badge de produto que subiu de preço |
| `inflation.text`| `#DC2626`| Texto da porcentagem de aumento (+X%) |
| `text.main` | `#0F172A` | Slate 900 com contraste 14:1 para leitura imediata |
| `text.muted`| `#475569` | Informações secundárias e quantidades |

---

## 3. Ergonomia e Micro-interações Táteis

* **Haptic Feedback (Vibração Fisiológica):**
  Ao marcar um produto no carrinho, uma vibração tátil leve (15ms) confirma a inclusão sem que a pessoa precise parar a caminhada para ler a tela.
* **Gaveta Dinâmica "No Carrinho":**
  A lista principal mantém apenas os itens que faltam pegar. Ao dar o check, o item desliza com elegância para a seção recolhida inferior com o subtotal atualizado em tempo real.
* **Sticky Footer:**
  O valor acumulado no carrinho fica sempre fixo na barra inferior com acesso em um clique ao **Scanner de Nota Fiscal**.
