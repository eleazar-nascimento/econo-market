import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMedian,
  filterPriceOutliers,
  simulateBasketAcrossStores,
  type StorePriceObservation,
} from '../src/services/basketRadarService.ts';
import { normalizePdvDescription } from '../src/services/productNormalizer.ts';

describe('basketRadarService - Waze dos Supermercados (Simulador de Cesta)', () => {
  it('deve calcular mediana e filtrar outliers extremos (> ±60%)', () => {
    assert.equal(computeMedian([10, 20, 30]), 20);
    assert.equal(computeMedian([10, 20, 30, 40]), 25);

    const cleaned = filterPriceOutliers([5.0, 5.2, 5.1, 49.9]); // 49.9 = caixa fechada/outlier
    assert.equal(cleaned.includes(49.9), false);
    assert.equal(cleaned.length, 3);
  });

  it('deve ranquear mercados de forma justa usando mediana para itens faltantes e sugerir Compra Dividida', () => {
    const listItems = [
      {
        id: '1',
        name: 'Arroz Tipo 1 Camil 5kg',
        quantity: 2,
        unit: 'UN',
        price: 32.0,
        isChecked: false,
      },
      {
        id: '2',
        name: 'Carne Bovina Moída',
        quantity: 2,
        unit: 'KG',
        price: 38.0,
        isChecked: false,
      },
      {
        id: '3',
        name: 'Leite Integral Piracanjuba 1L',
        quantity: 6,
        unit: 'UN',
        price: 5.5,
        isChecked: false,
      },
    ];

    const today = new Date().toISOString().split('T')[0];

    const observations: StorePriceObservation[] = [
      // Atacadão: excelente em arroz e leite, caro na carne
      {
        storeKey: 'atacadao',
        storeName: 'Atacadão Assaí',
        distanceKm: 2.4,
        productName: 'Arroz Tipo 1 Camil 5kg',
        normalizedProduct: normalizePdvDescription('Arroz Tipo 1 Camil 5kg'),
        unit: 'UN',
        unitPrice: 28.0,
        observedAt: today,
        source: 'supabase_community',
      },
      {
        storeKey: 'atacadao',
        storeName: 'Atacadão Assaí',
        distanceKm: 2.4,
        productName: 'Carne Bovina Moída',
        normalizedProduct: normalizePdvDescription('Carne Bovina Moída'),
        unit: 'KG',
        unitPrice: 44.0,
        observedAt: today,
        source: 'supabase_community',
      },
      {
        storeKey: 'atacadao',
        storeName: 'Atacadão Assaí',
        distanceKm: 2.4,
        productName: 'Leite Integral Piracanjuba 1L',
        normalizedProduct: normalizePdvDescription('Leite Integral Piracanjuba 1L'),
        unit: 'UN',
        unitPrice: 4.5,
        observedAt: today,
        source: 'supabase_community',
      },
      // Mercado do Bairro: carne bem mais barata, arroz e leite mais caros
      {
        storeKey: 'bairro',
        storeName: 'Mercado do Bairro',
        distanceKm: 0.9,
        productName: 'Arroz Tipo 1 Camil 5kg',
        normalizedProduct: normalizePdvDescription('Arroz Tipo 1 Camil 5kg'),
        unit: 'UN',
        unitPrice: 34.0,
        observedAt: today,
        source: 'supabase_community',
      },
      {
        storeKey: 'bairro',
        storeName: 'Mercado do Bairro',
        distanceKm: 0.9,
        productName: 'Carne Bovina Moída',
        normalizedProduct: normalizePdvDescription('Carne Bovina Moída'),
        unit: 'KG',
        unitPrice: 34.0,
        observedAt: today,
        source: 'supabase_community',
      },
      {
        storeKey: 'bairro',
        storeName: 'Mercado do Bairro',
        distanceKm: 0.9,
        productName: 'Leite Integral Piracanjuba 1L',
        normalizedProduct: normalizePdvDescription('Leite Integral Piracanjuba 1L'),
        unit: 'UN',
        unitPrice: 5.5,
        observedAt: today,
        source: 'supabase_community',
      },
    ];

    const result = simulateBasketAcrossStores(listItems, observations, {
      radiusKm: 5,
      mode: 'community_supabase',
    });

    assert.equal(result.rankings.length, 2);
    // Atacadão = 2*28 + 2*44 + 6*4.5 = 56 + 88 + 27 = 171
    // Bairro = 2*34 + 2*34 + 6*5.5 = 68 + 68 + 33 = 169 -> Bairro vence por R$ 2!
    assert.equal(result.rankings[0].storeName, 'Mercado do Bairro');
    assert.equal(result.rankings[0].estimatedBasketTotal, 169);
    assert.equal(result.rankings[0].coveragePercent, 100);
    assert.equal(result.rankings[0].confidenceLevel, 'alta');

    // Compra Dividida: Carne no Bairro (68) + Arroz e Leite no Atacadão (56 + 27 = 83) = 151 (economia extra de R$ 18!)
    assert.ok(result.splitSuggestion);
    assert.equal(result.splitSuggestion.combinedTotal, 151);
    assert.equal(result.splitSuggestion.extraSavingsOverBestSingle, 18);
  });
});
