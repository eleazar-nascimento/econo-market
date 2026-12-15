import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { useShoppingStore } from '../src/store/shoppingStore.ts';
import { parseNfceQrCode } from '../src/services/nfceParser.ts';
import {
  compareTotals,
  calculateItemVariation,
} from '../src/services/pricingService.ts';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '..');

describe('E2E User Journeys - Fluxos Ponta a Ponta do Usuário', () => {
  beforeEach(() => {
    useShoppingStore.getState().restoreDemoData();
  });

  it('Jornada E2E #1: Planejamento Mensal → Carrinho no Mercado → Scanner NFC-e SEFAZ → Conferência → Comprovantes', async () => {
    const store = useShoppingStore.getState();

    // 1. Dona de casa abre o app no mês ativo (Novembro / 2026) e clica em "Repetir Mês"
    store.setSelectedMonthId('2026-11');
    store.clonePreviousMonthList();

    let state = useShoppingStore.getState();
    assert.equal(
      state.getCheckedCount().checked,
      0,
      'Ao repetir o mês, todos os itens começam desmarcados (A Comprar)'
    );

    // 2. Adiciona um item extra antes de sair de casa ("Manteiga Aviação 200g")
    state.addItem({
      name: 'Manteiga Aviação 200g',
      quantity: 1,
      unit: 'UN',
      price: 14.5,
      previousPrice: 15.9,
      category: 'Laticínios',
    });

    state = useShoppingStore.getState();
    const addedButter = state.items.find(
      (i) => i.name === 'Manteiga Aviação 200g'
    );
    assert.ok(addedButter, 'Novo produto deve estar na lista ativa');

    // 3. No corredor do supermercado, marca os 3 primeiros itens no carrinho
    const firstThreeIds = state.items.slice(0, 3).map((i) => i.id);
    for (const id of firstThreeIds) {
      useShoppingStore.getState().toggleCheck(id);
    }

    state = useShoppingStore.getState();
    assert.equal(state.getCheckedCount().checked, 3);
    assert.ok(
      state.getCheckedTotal() > 0,
      'Subtotal no carrinho deve ser calculado em tempo real'
    );

    // 4. No caixa, abre a aba "Escanear" e lê o QR Code da NFC-e (SEFAZ)
    const qrUrl =
      'https://www.fazenda.sp.gov.br/nfce/qrcode?p=35261198765432000199650010000007771000007778|2|1|1|XYZ';
    const scannedResult = await parseNfceQrCode(qrUrl, {
      allowDemoFallback: true,
    });

    assert.equal(
      scannedResult.accessKey,
      '35261198765432000199650010000007771000007778'
    );
    assert.equal(scannedResult.items.length, 8);

    // 5. Na tela de Conferência da Nota (scan-review), remove 1 item avulso e confirma a importação
    const reviewedItems = scannedResult.items.slice(0, 7);
    const recalculatedTotal = reviewedItems.reduce(
      (acc, item) => acc + item.totalPrice,
      0
    );

    useShoppingStore.getState().importScannedInvoice({
      ...scannedResult,
      items: reviewedItems,
      totalAmount: recalculatedTotal,
    });

    // 6. Vai para a aba "Histórico > Comprovantes" e abre o comprovante recém-importado
    state = useShoppingStore.getState();
    const newestReceipt = state.purchases[0];
    assert.equal(
      newestReceipt.nfeAccessKey,
      '35261198765432000199650010000007771000007778'
    );
    assert.equal(newestReceipt.items.length, 7);

    // Abre o modal de detalhes do comprovante
    state.setSelectedPurchase(newestReceipt);
    assert.equal(
      useShoppingStore.getState().selectedPurchase?.id,
      newestReceipt.id
    );
  });

  it('Jornada E2E #2: Dashboard 6 Meses → Raio-X de Produto → Comparativo Flexível (Nov vs Jun) → Clonagem de Cesta Histórica', () => {
    const store = useShoppingStore.getState();

    // 1. Usuário navega no Dashboard Mensal e consulta o mês de Agosto / 2026 (OCR Foto)
    const augustMonth = store.getMonthById('2026-08');
    assert.ok(augustMonth);
    assert.equal(augustMonth.totalAmount, 318.7);

    const augustPurchases = store.getPurchasesByMonth('2026-08');
    assert.equal(augustPurchases.length, 1);
    assert.equal(augustPurchases[0].origin, 'ocr_photo');
    assert.equal(augustPurchases[0].storeName, 'Atacadão Assaí');

    // 2. Verifica o Raio-X de Preço de 6 meses do Azeite de Oliva
    const oliveOil = store.trackedProducts.find((p) =>
      p.name.includes('Azeite')
    );
    assert.ok(oliveOil);
    assert.equal(oliveOil.lowestPrice, 32.9); // Junho
    assert.equal(oliveOil.highestPrice, 42.9); // Novembro

    // 3. Vai para a aba "Comparativo" e escolhe comparar Novembro (2026-11) contra Junho (2026-06)
    store.setComparisonMonths('2026-11', '2026-06');
    const stateAfterComp = useShoppingStore.getState();
    assert.equal(stateAfterComp.comparisonMonthAId, '2026-11');
    assert.equal(stateAfterComp.comparisonMonthBId, '2026-06');

    const juneMonth = stateAfterComp.getMonthById('2026-06')!;
    const novMonth = stateAfterComp.getMonthById('2026-11')!;
    const comparisonBanner = compareTotals(
      novMonth.totalAmount,
      juneMonth.totalAmount
    );
    assert.equal(comparisonBanner.isCheaper, true); // 289.30 vs 329.80 (-12.3%)

    // Verifica variação do Azeite entre Novembro (42.90) e Junho (32.90)
    const oliveVariation = calculateItemVariation(42.9, 32.9);
    assert.equal(oliveVariation.status, 'expensive');
    assert.equal(oliveVariation.variationPercent, 30.4);

    // 4. Clona a cesta de Agosto / 2026 diretamente para a lista ativa
    store.cloneSpecificMonthList('2026-08');
    const finalState = useShoppingStore.getState();
    assert.equal(finalState.selectedMonthId, '2026-11');
    assert.equal(
      finalState.items.length,
      augustPurchases[0].items.length,
      'A lista ativa deve conter exatamente os itens clonados de Agosto'
    );
  });

  it('Jornada E2E #3: Contrato de seletores testID nas telas para Maestro & Playwright', () => {
    const expectedTestIds: { file: string; testIds: string[] }[] = [
      {
        file: 'app/(tabs)/index.tsx',
        testIds: [
          'btn-repeat-month',
          'btn-open-add-modal',
          'btn-reset-db',
          'btn-confirm-reset-zero',
          'btn-confirm-restore-demo',
          'btn-view-savings',
          'btn-clear-cart',
          'btn-scan-checkout',
          'btn-replay-onboarding',
          'btn-open-basket-radar',
        ],
      },
      {
        file: 'app/onboarding.tsx',
        testIds: ['btn-skip-onboarding'],
      },
      {
        file: 'app/(tabs)/scanner.tsx',
        testIds: [
          'mode-qr',
          'mode-photo',
          'scanner-month-selector',
          'btn-enable-camera',
          'btn-open-captcha-modal',
          'btn-test-public-nfc-sefaz',
          'btn-test-public-nfc-ai',
          'btn-fill-sefaz-captcha-text',
          'btn-solve-captcha-with-ai',
          'btn-capture-photo',
          'btn-pick-gallery',
        ],
      },
      {
        file: 'app/scan-review.tsx',
        testIds: ['month-selector-review', 'btn-save-scan-review'],
      },
      {
        file: 'app/(tabs)/history.tsx',
        testIds: ['tab-dashboard', 'tab-receipts', 'btn-history-reset-db'],
      },
    ];

    for (const entry of expectedTestIds) {
      const content = fs.readFileSync(
        path.join(PROJECT_ROOT, entry.file),
        'utf-8'
      );
      for (const id of entry.testIds) {
        assert.ok(
          content.includes(`testID="${id}"`),
          `Seletor E2E testID="${id}" deve existir em ${entry.file}`
        );
      }
    }
  });

  it('Jornada E2E #4: Validação dos fluxos Maestro Mobile (.maestro/*.yaml) e Playwright Web (e2e/)', () => {
    const maestroFlows = [
      '.maestro/config.yaml',
      '.maestro/01-lista-e-carrinho.yaml',
      '.maestro/02-comparativo-entre-meses.yaml',
      '.maestro/03-scanner-nfce-sefaz.yaml',
      '.maestro/04-dashboard-e-comprovantes.yaml',
    ];

    for (const flow of maestroFlows) {
      const fullPath = path.join(PROJECT_ROOT, flow);
      assert.ok(fs.existsSync(fullPath), `Fluxo Maestro ausente: ${flow}`);
      const content = fs.readFileSync(fullPath, 'utf-8');
      assert.ok(
        content.includes('appId: com.economarket.app'),
        `O fluxo ${flow} deve declarar appId: com.economarket.app`
      );
    }

    const playwrightSpec = path.join(PROJECT_ROOT, 'e2e/econo-market.spec.ts');
    assert.ok(fs.existsSync(playwrightSpec), 'Spec Playwright ausente');
  });
});
