---
topic: "EconoMarket — Mapa de Conteúdo e Visão Geral do Projeto"
tags:
  - project/econo-market
  - meta/moc
  - offline-first
  - mobile/react-native
  - database/watermelondb
  - ai/ocr-vision
  - fintech/nfce
verified_by_reviewer: true
last_updated: "2026-10-31T00:52:00Z"
---

# 🛒 EconoMarket — Base de Conhecimento (MOC)

> **EconoMarket** é um aplicativo mobile Offline-First construído em **React Native, Expo SDK 58, Expo Router, NativeWind v4, WatermelonDB e Reanimated**.
> 
> O foco do app é atender a dona de casa ou responsável pelas compras do mês que repete compras mensalmente, fornecendo:
> 1. **Lista de compras inteligente e recorrente** com checkboxes e modo "No Mercado".
> 2. **Comparativo de preços mês a mês** (preço atual vs mês anterior, identificação de itens que subiram ou baixaram de preço).
> 3. **Comparativo do valor total do carrinho** (Gasto total do mês atual vs anterior).
> 4. **Escaneamento Híbrido de Notas Fiscais**:
>    - **Opção A (Principal):** Leitor de QR Code da NFC-e/SAT (extração 100% exata de itens, quantidades e valores da SEFAZ).
>    - **Opção B (Fallback IA):** Foto do cupom fiscal com OCR multimodal (Gemini Flash Vision) para estruturação automática em JSON.
> 5. **Arquitetura 100% Offline-First** via **WatermelonDB**, já preparado para sincronização em nuvem e login no futuro.

---

## 📌 Mapa de Conteúdo (MOC)

| Área de Conhecimento | Documento Obsidian | Foco Principal |
| :--- | :--- | :--- |
| **Regras de Negócio** | [[regras-de-negocio-comparativo-precos]] | Algoritmo de comparação mês a mês, detecção de inflação por item e listas recorrentes |
| **Escaneamento de Notas** | [[scanner-nfce-e-ocr-ia]] | Fluxo duplo: QR Code NFC-e (SEFAZ) + OCR por Foto (Gemini Vision) + Tela de conferência |
| **Arquitetura & Dados** | [[arquitetura-offline-first-watermelondb]] | Modelagem de dados WatermelonDB, reatividade RxJS e preparação para sync nuvem |
| **Design System & UI** | [[design-system-and-ui]] | Identidade autoral Fresh Market & Smart Saver (Slate 50, Emerald, alvos 44px) |
| **Dashboard & Histórico** | [[dashboard-analitico-e-historico-interativo]] | Gráfico 6 meses, Raio-X de produtos, comparativo flexível e comprovantes interativos |
| **Monetização, IA & Supabase** | [[monetizacao-ia-e-arquitetura-supabase]] | Comparativo Supabase vs MongoDB, Edge Functions para Gemini IA, planos Freemium e Waze de Preços |
| **Roadmap Médio Prazo (Waze)** | [[roadmap-waze-dos-supermercados]] | Especificação do comparador geolocalizado "Onde minha lista sai mais barata hoje" + Entity Resolution |
| **Produtos Canônicos & Edge IA** | [[produtos-canonicos-aliases-e-edge-function]] | Deduplicação entre mercados (EAN vs balança, `product_aliases`, normalizador PDV) e Edge Function `/scan-receipt` |
| **Landing Page Web** | `econo-market-lp` | React 19 + Vite 6 + Tailwind CSS com simulador interativo ao vivo |

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia | Detalhes | Justificativa |
| :--- | :--- | :--- | :--- |
| **Framework Base** | Expo / React Native | Expo SDK 58 / RN 0.88 | Ecossistema moderno com New Architecture e suporte multiplataforma |
| **Roteamento** | Expo Router | v58 | Navegação baseada em arquivos com Tabs e Modais |
| **Banco Offline-First** | WatermelonDB | v0.27+ | Banco reativo de alta performance com engine nativo pronto para sync em nuvem |
| **Estilização** | NativeWind / Tailwind | v4 | Estilização declarativa ágil com paleta inspirada no NomadLog |
| **Ícones** | Lucide React Native | ^0.468 | Ícones consistentes e legíveis |
| **Câmera & Scanner** | Expo Camera / BarcodeScanner | SDK 58 | Leitura rápida de QR Code de NFC-e |
| **Visão Computacional** | Gemini Flash Vision API | 2.5/Flash | Extração inteligente de cupons fiscais físicos fotografados |
| **Animações** | React Native Reanimated | 4.x | Feedback tátil e transições a 60fps na thread UI |

