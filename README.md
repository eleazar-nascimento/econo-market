# 🛒 EconoMarket — Lista Inteligente & Comparador de Preços

Aplicativo mobile **Offline-First** construído com **React Native, Expo SDK 58, Expo Router, NativeWind v4 e WatermelonDB**, com identidade visual inspirada no projeto **NomadLog**.

Feito sob medida para quem realiza compras mensais de supermercado e deseja:
1. **Recorrência sem esforço:** Clonar e planejar as compras do mês com 1 clique.
2. **Modo Supermercado ("No Carrinho"):** Checkboxes ergonômicos e totalizador em tempo real na palma da mão.
3. **Comparativo Mês a Mês:**
   - Comparação do gasto total do mês atual contra o mês anterior.
   - Detecção item a item de produtos que **subiram de preço (🔴)** ou ficaram **mais baratos (🟢)**.
   - Cálculo da inflação pessoal e valor total economizado em reais.
4. **Escaneamento Híbrido de Notas Fiscais:**
   - **Opção A (Principal - 100% precisa):** Leitura de QR Code da NFC-e/SAT direto da SEFAZ estadual.
   - **Opção B (Fallback - IA Multimodal):** Foto do cupom com OCR inteligente (Gemini Flash Vision) para estruturação em JSON.
   - **Tela de Conferência:** Revisão e aprovação dos itens e preços antes de gravar no banco.
5. **100% Offline-First (WatermelonDB):** Os dados residem no aparelho e o schema já está estruturado para sincronização em nuvem e login no futuro.

---

## 🧭 Base de Conhecimento (Obsidian)

Toda a arquitetura e regras de negócio estão documentadas na pasta [`references/proj-econo-market/`](./references/proj-econo-market/):
* `_project.md` — MOC (Map of Content) e Visão Geral
* `regras-de-negocio-comparativo-precos.md` — Motor de cálculo de preços e inflação doméstica
* `scanner-nfce-e-ocr-ia.md` — Especificação do fluxo de QR Code NFC-e e OCR com IA
* `arquitetura-offline-first-watermelondb.md` — Modelagem de dados e sync
* `design-system-and-ui.md` — Paleta de cores, tipografia e ergonomia

---

## 🛠️ Tecnologias Utilizadas

* **Framework:** React Native 0.88 + Expo SDK 58
* **Navegação:** Expo Router (File-based routing com Tabs e Modais)
* **Banco de Dados Local:** WatermelonDB (Reativo com RxJS)
* **Estilização:** NativeWind v4 + Tailwind CSS (com paleta Emerald & Dark Canvas)
* **Tipografia:** Space Grotesk
* **Ícones:** Lucide React Native
* **Animações & Gestos:** React Native Reanimated 4 + Gesture Handler
* **Estado Global:** Zustand

---

## 🚀 Como Executar

### 1. Instalar Dependências
```bash
npm install
```

### 2. Iniciar o Ambiente de Desenvolvimento
```bash
# Iniciar o servidor Expo Metro
npm run start

# Rodar no emulador Android
npm run android

# Rodar no simulador iOS
npm run ios

# Rodar na Web
npm run web
```

