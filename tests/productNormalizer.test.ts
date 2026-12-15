import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isGlobalEan,
  normalizePdvDescription,
  computeTokenSimilarity,
  resolveCanonicalProduct,
} from '../src/services/productNormalizer.ts';

describe('productNormalizer - Produtos Canônicos e Aliases entre Mercados', () => {
  it('deve aceitar EAN-13 industrializado (789...) e rejeitar etiquetas internas de balança (prefixo 2)', () => {
    assert.equal(isGlobalEan('7896006711124'), true);
    assert.equal(isGlobalEan('2001450003890'), false);
    assert.equal(isGlobalEan('0000000000000'), false);
    assert.equal(isGlobalEan('12345'), false);
  });

  it('deve expandir abreviações de cupom fiscal brasileiro (PDV)', () => {
    assert.equal(
      normalizePdvDescription('CARNE BOV MOIDA 1A RESF KG'),
      'carne bovina moida resfriada'
    );
    assert.equal(
      normalizePdvDescription('ARR T1 CAMIL 5KG'),
      'arroz tipo1 camil 5kg'
    );
    assert.equal(
      normalizePdvDescription('LT INT PIRACANJUBA 1L'),
      'leite integral piracanjuba 1l'
    );
  });

  it('deve sugerir ou vincular "CARNE BOV MOIDA 1A" com "Carne Bovina Moída" na mesma unidade KG', () => {
    const catalog = [
      {
        name: 'Carne Bovina Moída',
        unit: 'KG',
        lastPrice: 36.9,
      },
      {
        name: 'Arroz Tipo 1 Camil 5kg',
        unit: 'UN',
        barcode: '7896006711124',
        lastPrice: 32.5,
      },
    ];

    const resMeat = resolveCanonicalProduct(
      {
        rawName: 'CARNE BOV MOIDA 1A KG',
        unit: 'KG',
        barcode: '2001450003890', // etiqueta de balança ignorada!
        storeName: 'Supermercado B',
      },
      catalog
    );

    assert.equal(resMeat.matched, true);
    assert.equal(resMeat.canonicalName, 'Carne Bovina Moída');

    const resRiceByEan = resolveCanonicalProduct(
      {
        rawName: 'ARROZ BENEF CAMIL TP1 5KG',
        unit: 'UN',
        barcode: '7896006711124',
        storeName: 'Atacadão',
      },
      catalog
    );

    assert.equal(resRiceByEan.matched, true);
    assert.equal(resRiceByEan.matchType, 'ean');
    assert.equal(resRiceByEan.canonicalName, 'Arroz Tipo 1 Camil 5kg');
  });

  it('deve priorizar alias confirmado pelo usuário em compras futuras', () => {
    const catalog = [
      { name: 'Carne Bovina Moída', unit: 'KG', lastPrice: 38.9 },
    ];
    const aliases = [
      {
        id: 'a-1',
        canonicalName: 'Carne Bovina Moída',
        rawName: 'PATINHO MOIDO RESF',
        normalizedRawName: normalizePdvDescription('PATINHO MOIDO RESF'),
        storeName: 'Açougue Central',
        unit: 'KG',
        confidence: 1,
        createdAt: Date.now(),
      },
    ];

    const res = resolveCanonicalProduct(
      {
        rawName: 'PATINHO MOIDO RESF',
        unit: 'KG',
        storeName: 'Açougue Central',
      },
      catalog,
      aliases
    );

    assert.equal(res.matched, true);
    assert.equal(res.matchType, 'alias');
    assert.equal(res.canonicalName, 'Carne Bovina Moída');
  });

  it('deve pontuar alta similaridade de tokens para nomes abreviados', () => {
    const score = computeTokenSimilarity(
      normalizePdvDescription('LT INT PIRACANJUBA 1L'),
      normalizePdvDescription('Leite Integral Piracanjuba 1L')
    );
    assert.equal(score, 1);
  });
});
