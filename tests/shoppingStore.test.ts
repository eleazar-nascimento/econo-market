import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { useShoppingStore } from '../src/store/shoppingStore.ts';

describe('shoppingStore - Gerenciamento Multi-Meses, Comprovantes e Lista', () => {
  beforeEach(() => {
    // Reseta o estado principal antes de cada teste
    useShoppingStore.getState().restoreDemoData();
  });

  it('deve inicializar com 6 meses de histórico (Jun/2026 a Nov/2026)', () => {
    const state = useShoppingStore.getState();
    assert.equal(state.months.length, 6);
    assert.equal(state.months[0].id, '2026-11');
    assert.equal(state.months[5].id, '2026-06');
  });

  it('deve conter comprovantes detalhados e curvas de preço de produtos para o Dashboard', () => {
    const state = useShoppingStore.getState();
    assert.ok(state.purchases.length >= 5, 'Deve ter pelo menos 5 comprovantes');
    assert.ok(
      state.trackedProducts.length >= 6,
      'Deve ter pelo menos 6 produtos monitorados no Raio-X'
    );

    for (const product of state.trackedProducts) {
      assert.equal(
        product.history.length,
        6,
        `Produto ${product.name} deve ter histórico de 6 meses`
      );
    }
  });

  it('deve calcular corretamente as médias mensais, mês mais barato e mês mais caro', () => {
    const { average, lowestMonth, highestMonth } =
      useShoppingStore.getState().getMonthlyAverages();

    assert.ok(average > 0);
    assert.equal(lowestMonth.id, '2026-11'); // R$ 289,30
    assert.equal(highestMonth.id, '2026-07'); // R$ 345,10
  });

  it('deve permitir selecionar um comprovante para abrir o Modal de Detalhes', () => {
    const state = useShoppingStore.getState();
    const targetPurchase = state.purchases[0];

    state.setSelectedPurchase(targetPurchase);
    const updated = useShoppingStore.getState().selectedPurchase;

    assert.ok(updated);
    assert.equal(updated.id, targetPurchase.id);
    assert.equal(updated.storeName, targetPurchase.storeName);
    assert.ok(updated.items.length > 0);
  });

  it('deve adicionar, marcar/desmarcar e remover itens da lista ativa recalculando o subtotal', () => {
    const initialCount = useShoppingStore.getState().items.length;

    useShoppingStore.getState().addItem({
      name: 'Queijo Minas Frescal 500g',
      quantity: 2,
      unit: 'UN',
      price: 18.5,
      previousPrice: 20.0,
      category: 'Laticínios',
    });

    const afterAdd = useShoppingStore.getState().items;
    assert.equal(afterAdd.length, initialCount + 1);
    const addedItem = afterAdd[0];
    assert.equal(addedItem.name, 'Queijo Minas Frescal 500g');
    assert.equal(addedItem.isChecked, false);

    // Marca item no carrinho
    useShoppingStore.getState().toggleCheck(addedItem.id);
    const checkedItem = useShoppingStore
      .getState()
      .items.find((i) => i.id === addedItem.id);
    assert.equal(checkedItem?.isChecked, true);

    // Remove item
    useShoppingStore.getState().removeItem(addedItem.id);
    assert.equal(useShoppingStore.getState().items.length, initialCount);
  });

  it('deve clonar a cesta de um mês específico (ex: Setembro 2026-09) para a lista atual', () => {
    useShoppingStore.getState().cloneSpecificMonthList('2026-09');
    const state = useShoppingStore.getState();

    assert.equal(state.selectedMonthId, '2026-11');
    assert.equal(state.items.length, 11); // Setembro possui 11 itens detalhados
    assert.ok(state.items.every((i) => i.isChecked === false));
  });

  it('deve importar uma nota fiscal escaneada e adicionar tanto nos comprovantes quanto na lista', () => {
    const prevPurchasesCount = useShoppingStore.getState().purchases.length;

    useShoppingStore.getState().importScannedInvoice({
      storeName: 'Mercado Teste Pipeline',
      date: '31/10/2026',
      totalAmount: 45.8,
      origin: 'qr_nfce',
      accessKey: '35261011112222333344445555666677778888999900',
      items: [
        {
          id: 'scan-1',
          name: 'Macarrão Italiano 500g',
          quantity: 2,
          unit: 'UN',
          unitPrice: 12.9,
          totalPrice: 25.8,
          previousPrice: 14.0,
        },
        {
          id: 'scan-2',
          name: 'Molho de Tomate Artesanal',
          quantity: 1,
          unit: 'UN',
          unitPrice: 20.0,
          totalPrice: 20.0,
        },
      ],
    });

    const state = useShoppingStore.getState();
    assert.equal(state.purchases.length, prevPurchasesCount + 1);
    assert.equal(state.purchases[0].storeName, 'Mercado Teste Pipeline');
    assert.equal(state.purchases[0].items.length, 2);
  });

  it('deve zerar a base para testes do zero (resetAllData) e restaurar dados demo (restoreDemoData)', () => {
    useShoppingStore.getState().resetAllData();
    const zeroed = useShoppingStore.getState();

    assert.equal(zeroed.isDemoData, false);
    assert.equal(zeroed.items.length, 0);
    assert.equal(zeroed.purchases.length, 0);
    assert.equal(zeroed.trackedProducts.length, 0);
    assert.equal(zeroed.months.length, 1);
    assert.equal(zeroed.months[0].totalAmount, 0);

    // Deve permitir adicionar item na base zerada e recalcular o mês ativo
    zeroed.addItem({
      name: 'Café Torrado 500g',
      quantity: 2,
      unit: 'UN',
      price: 21.5,
      category: 'Mercearia',
    });
    const afterAddZero = useShoppingStore.getState();
    assert.equal(afterAddZero.items.length, 1);
    assert.equal(afterAddZero.months[0].totalAmount, 43.0);

    // Restaura dados de demonstração (6 meses)
    useShoppingStore.getState().restoreDemoData();
    const restored = useShoppingStore.getState();
    assert.equal(restored.isDemoData, true);
    assert.equal(restored.months.length, 6);
    assert.ok(restored.purchases.length >= 5);
    assert.ok(restored.trackedProducts.length >= 6);
  });

  it('permite selecionar o mês de destino ao subir nota fiscal (criando novos meses mesmo após limpar a base)', () => {
    useShoppingStore.getState().resetAllData();

    // Seleciona Outubro / 2026 (2026-10) como mês de destino no scanner
    useShoppingStore.getState().setTargetScanMonthId('2026-10');
    assert.equal(useShoppingStore.getState().targetScanMonthId, '2026-10');

    // Sobe uma nota em Outubro / 2026 (2026-10)
    useShoppingStore.getState().importScannedInvoice(
      {
        storeName: 'Supermercados BH',
        date: '2026-10-31',
        totalAmount: 168.68,
        origin: 'qr_nfce',
        items: [
          {
            id: 'bh-1',
            name: 'File Peito Frango Sadia 1kg',
            quantity: 2,
            unit: 'un',
            unitPrice: 21.9,
            totalPrice: 43.8,
          },
        ],
      },
      '2026-10'
    );

    const afterOct = useShoppingStore.getState();
    assert.equal(afterOct.selectedMonthId, '2026-10');
    const octMonth = afterOct.months.find((m) => m.id === '2026-10');
    assert.ok(octMonth, 'O mês Outubro / 2026 (2026-10) deve ser criado automaticamente');
    assert.equal(octMonth.label, 'Outubro / 2026');
    assert.equal(octMonth.totalAmount, 168.68);

    // Agora sobe uma segunda nota em Setembro / 2026 (2026-09) para comparar preços entre meses
    useShoppingStore.getState().importScannedInvoice(
      {
        storeName: 'Supermercados BH',
        date: '2026-09-25',
        totalAmount: 39.8,
        origin: 'ocr_photo',
        items: [
          {
            id: 'bh-sep-1',
            name: 'File Peito Frango Sadia 1kg',
            quantity: 2,
            unit: 'un',
            unitPrice: 19.9,
            totalPrice: 39.8,
          },
        ],
      },
      '2026-09'
    );

    const afterSep = useShoppingStore.getState();
    const sepMonth = afterSep.months.find((m) => m.id === '2026-09');
    assert.ok(sepMonth, 'O mês Setembro / 2026 (2026-09) deve ser criado automaticamente');
    assert.equal(sepMonth.totalAmount, 39.8);

    // Verifica que o produto rastreado possui histórico ordenado cronologicamente (Set/26 -> Out/26)
    const frango = afterSep.trackedProducts.find((tp) =>
      tp.name.includes('File Peito Frango')
    );
    assert.ok(frango);
    assert.equal(frango.history.length, 2);
    assert.equal(frango.history[0].monthId, '2026-09');
    assert.equal(frango.history[0].price, 19.9);
    assert.equal(frango.history[1].monthId, '2026-10');
    assert.equal(frango.history[1].price, 21.9);

    useShoppingStore.getState().restoreDemoData();
  });
});


