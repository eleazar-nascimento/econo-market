---
topic: "EconoMarket — Design System & Especificação de UI"
tags:
  - project/econo-market
  - design-system
  - ui-ux
  - nativewind
  - nomad-log-ref
last_updated: "2026-10-31T00:52:00Z"
---

# 🎨 Design System & Especificação de UI (Referência NomadLog)

O **EconoMarket** herda a base visual sólida do **NomadLog** (Dark Mode sofisticado, cards em superfícies profundas, tipografia Space Grotesk e componentes NativeWind v4), adaptando a paleta de acentos para o universo de **economia doméstica e compras de supermercado**.

---

## 1. Paleta de Cores

| Token Tailwind | Cor Hex | Uso Principal |
| :--- | :--- | :--- |
| `primary.DEFAULT` | `#10B981` (Emerald) | Ação primária, economia, fresh food, confirmação |
| `primary.dark` | `#059669` | Estados de hover e botões pressionados |
| `savings.green` | `#10B981` | Badges de produtos mais baratos (-X%), queda de preço |
| `inflation.red` | `#EF4444` | Badges de produtos mais caros (+X%), alerta de gasto |
| `warning.yellow` | `#F59E0B` | Itens sem histórico de preço ou pendentes |
| `grayscale.900` | `#080A0F` | Fundo profundo, bottom-sheets |
| `grayscale.800` | `#0F121A` | Fundo principal da aplicação (Dark Canvas) |
| `grayscale.700` | `#161B26` | Superfície de cartões, listas e modais |
| `grayscale.600` | `#242B38` | Bordas, divisores e inputs inativos |
| `grayscale.400` | `#94A3B8` | Textos secundários, legendas e quantidades |
| `grayscale.100` | `#FFFFFF` | Textos principais, títulos e números destacados |

---

## 2. Tipografia (Space Grotesk)

Mantendo a consistência do ecossistema do desenvolvedor:
* **Large Title (34px, Bold):** Destaque do total do mês atual vs anterior.
* **Title 2 (24px, SemiBold):** Títulos de telas e cards de destaque.
* **Headline (18px, SemiBold):** Nomes dos produtos na lista e cabeçalhos de categorias.
* **Body (16px, Regular):** Descrições e notas.
* **Caption / Footnote (12-13px, Medium):** Badges de variação percentual (`-12%`, `+8%`), data e mercado.

---

## 3. Ergonomia no Supermercado (UX)

Uma pessoa empurrando um carrinho de supermercado com uma mão precisa conseguir usar o app com a outra mão:
1. **Zona de Alcance do Polegar:**
   - Botão flutuante de check ou scanner na parte inferior da tela.
   - Barra fixa inferior (Sticky Footer) exibindo o **Total em tempo real** e progresso da lista (ex: `14 de 28 itens no carrinho`).
2. **Micro-interações com Reanimated:**
   - Ao clicar no checkbox: animação suave de risco no texto com feedback tátil (Haptics).
   - O item marcado vai automaticamente para a seção inferior recolhível *"Itens no Carrinho"*, mantendo a visão limpa apenas do que falta pegar.

