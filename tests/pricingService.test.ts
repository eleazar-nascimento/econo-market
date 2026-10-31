import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  compareTotals,
  calculateItemVariation,
  formatCurrencyBRL,
} from '../src/services/pricingService.ts';

describe('pricingService - Regras de Negócio de Comparação de Preços', () => {
  describe('compareTotals()', () => {
    it('deve detectar economia quando o mês atual é mais barato que o anterior', () => {
      const result = compareTotals(289.3, 312.4);
      assert.equal(result.isCheaper, true);
      assert.equal(result.isMoreExpensive, false);
      assert.equal(Math.round(result.difference * 100) / 100, -23.1);
      assert.equal(result.percentChange, -7.4);
    });

    it('deve detectar aumento (inflação) quando o mês atual é mais caro', () => {
      const result = compareTotals(337.2, 318.7);
      assert.equal(result.isCheaper, false);
      assert.equal(result.isMoreExpensive, true);
      assert.equal(Math.round(result.difference * 100) / 100, 18.5);
      assert.equal(result.percentChange, 5.8);
    });

    it('deve lidar com mês anterior zerado sem divisão por zero', () => {
      const result = compareTotals(150.0, 0);
      assert.equal(result.percentChange, 0);
      assert.equal(result.difference, 150.0);
    });
  });

  describe('calculateItemVariation()', () => {
    it('deve classificar como "new" quando não há preço anterior', () => {
      const resUndefined = calculateItemVariation(19.9, undefined);
      assert.equal(resUndefined.status, 'new');
      assert.equal(resUndefined.badgeText, 'Item Novo');

      const resZero = calculateItemVariation(19.9, 0);
      assert.equal(resZero.status, 'new');
    });

    it('deve classificar como "cheaper" quando a queda for <= -3%', () => {
      const res = calculateItemVariation(29.9, 32.5); // -8.0%
      assert.equal(res.status, 'cheaper');
      assert.equal(res.variationPercent, -8);
      assert.equal(res.badgeText, '-8%');
    });

    it('deve classificar como "expensive" quando a alta for >= +3%', () => {
      const res = calculateItemVariation(42.9, 36.9); // +16.3%
      assert.equal(res.status, 'expensive');
      assert.equal(res.variationPercent, 16.3);
      assert.equal(res.badgeText, '+16.3%');
    });

    it('deve classificar como "stable" quando a variação estiver entre -2.9% e +2.9%', () => {
      const res = calculateItemVariation(2.79, 2.78); // +0.4%
      assert.equal(res.status, 'stable');
      assert.equal(res.badgeText, 'Preço Estável');
    });
  });

  describe('formatCurrencyBRL()', () => {
    it('deve formatar valores numéricos no padrão monetário brasileiro (R$)', () => {
      const formatted = formatCurrencyBRL(289.3);
      assert.match(formatted, /R\$\s*289,30/);
    });
  });
});

