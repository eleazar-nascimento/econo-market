import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseNfceQrCode } from '../src/services/nfceParser.ts';

describe('nfceParser - Extração de QR Code da Nota Fiscal (SEFAZ)', () => {
  it('deve extrair a chave de acesso de 44 dígitos de uma URL SEFAZ válida', async () => {
    const sampleUrl =
      'https://www.fazenda.sp.gov.br/nfce/qrcode?p=35261012345678000190650010000001231000001234|2|1|1|A1B2C3';
    const result = await parseNfceQrCode(sampleUrl);

    assert.equal(
      result.accessKey,
      '35261012345678000190650010000001231000001234'
    );
    assert.equal(result.origin, 'qr_nfce');
    assert.ok(result.storeName.length > 0);
    assert.ok(result.items.length >= 5);
  });

  it('deve garantir que todos os itens extraídos possuem preços e quantidades válidos', async () => {
    const result = await parseNfceQrCode('https://sefaz.sp.gov.br/nfce?p=invalid');

    // Mesmo sem chave na URL, deve usar fallback de 44 dígitos e retornar os itens estruturados
    assert.equal(result.accessKey?.length, 44);
    for (const item of result.items) {
      assert.ok(item.id, 'Item deve ter id');
      assert.ok(item.name.length > 0, 'Item deve ter nome');
      assert.ok(item.quantity > 0, 'Quantidade deve ser > 0');
      assert.ok(item.unitPrice > 0, 'Preço unitário deve ser > 0');
      assert.ok(item.totalPrice > 0, 'Preço total deve ser > 0');
    }
  });
});

