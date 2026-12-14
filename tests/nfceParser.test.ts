import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseNfceQrCode,
  decodeNfceAccessKey,
  parseSefazHtml,
  parseSefazPlainText,
  validateReceiptQrCode,
} from '../src/services/nfceParser.ts';
import {
  PUBLIC_NFC_TEST_QR_URL,
  PUBLIC_NFC_TEST_ACCESS_KEY,
  PUBLIC_NFC_TEST_SEFAZ_TEXT,
  PUBLIC_NFC_JPEG_BASE64,
} from '../src/services/publicNfcTestAsset.ts';

describe('nfceParser - Extração de QR Code da Nota Fiscal (SEFAZ)', () => {
  it('deve extrair a chave de acesso de 44 dígitos de uma URL SEFAZ válida', async () => {
    const sampleUrl =
      'https://www.fazenda.sp.gov.br/nfce/qrcode?p=35261012345678000190650010000001231000001234|2|1|1|A1B2C3';
    const result = await parseNfceQrCode(sampleUrl, {
      allowDemoFallback: true,
    });

    assert.equal(
      result.accessKey,
      '35261012345678000190650010000001231000001234'
    );
    assert.equal(result.ufSigla, 'SP');
    assert.equal(result.cnpjFormatted, '12.345.678/0001-90');
    assert.equal(result.origin, 'qr_nfce');
    assert.ok(result.storeName.length > 0);
    assert.ok(result.items.length >= 5);
  });

  it('deve decodificar UF, CNPJ, Ano/Mês e Número da Nota a partir da chave de 44 dígitos', () => {
    const meta = decodeNfceAccessKey(
      '41261098765432000110650020000009871000009871'
    );
    assert.ok(meta);
    assert.equal(meta.ufCode, '41');
    assert.equal(meta.ufSigla, 'PR');
    assert.equal(meta.yearMonth, '10/2026');
    assert.equal(meta.cnpjFormatted, '98.765.432/0001-10');
    assert.equal(meta.series, '2');
    assert.equal(meta.invoiceNumber, '987');
  });

  it('deve extrair produtos e total de um HTML real do portal da SEFAZ NFC-e', () => {
    const sampleSefazHtml = `
      <div id="u20" class="txtTopo">SUPERMERCADO CONDOR LTDA</div>
      <table>
        <tr id="Item + 1">
          <td>
            <span class="txtTit">ARROZ PARBOILIZADO 5KG</span>
            <span class="Rqtd"><strong>Qtde.:</strong>2</span>
            <span class="RUN"><strong>UN:</strong>UN</span>
            <span class="RvlUnit"><strong>Vl. Unit.:</strong>   27,90</span>
          </td>
          <td><span class="valor">55,80</span></td>
        </tr>
        <tr id="Item + 2">
          <td>
            <span class="txtTit">BANANA CATURRA</span>
            <span class="Rqtd"><strong>Qtde.:</strong>1,500</span>
            <span class="RUN"><strong>UN:</strong>KG</span>
            <span class="RvlUnit"><strong>Vl. Unit.:</strong>   6,90</span>
          </td>
          <td><span class="valor">10,35</span></td>
        </tr>
      </table>
      <span class="totalNumb txtMax">66,15</span>
    `;

    const parsed = parseSefazHtml(sampleSefazHtml);
    assert.equal(parsed.storeName, 'SUPERMERCADO CONDOR LTDA');
    assert.equal(parsed.totalAmount, 66.15);
    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.items[0].name, 'ARROZ PARBOILIZADO 5KG');
    assert.equal(parsed.items[0].quantity, 2);
    assert.equal(parsed.items[0].unitPrice, 27.9);
    assert.equal(parsed.items[0].totalPrice, 55.8);
    assert.equal(parsed.items[1].unit, 'KG');
    assert.equal(parsed.items[1].quantity, 1.5);
  });

  it('deve extrair produtos de texto copiado da SEFAZ pós-CAPTCHA (parseSefazPlainText)', () => {
    const copiedFromSefazAfterCaptcha = `
      DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA
      CARREFOUR COMERCIO E INDUSTRIA LTDA
      CNPJ: 45.543.915/0001-81
      LEITE INTEGRAL PIRACANJUBA 1L (Código: 7898215150015) Qtde.: 6 UN: UN Vl. Unit.: 4,79 Vl. Total 28,74
      CAFE PILAO TORRADO 500G (Código: 7891000100012) Qtde.: 2 UN: UN Vl. Unit.: 18,90 Vl. Total 37,80
      Valor a pagar R$: 66,54
    `;

    const parsed = parseSefazPlainText(copiedFromSefazAfterCaptcha);
    assert.equal(parsed.storeName, 'CARREFOUR COMERCIO E INDUSTRIA LTDA');
    assert.equal(parsed.totalAmount, 66.54);
    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.items[0].name, 'LEITE INTEGRAL PIRACANJUBA 1L');
    assert.equal(parsed.items[0].quantity, 6);
    assert.equal(parsed.items[0].unitPrice, 4.79);
    assert.equal(parsed.items[0].totalPrice, 28.74);
    assert.equal(parsed.items[1].name, 'CAFE PILAO TORRADO 500G');
    assert.equal(parsed.items[1].totalPrice, 37.8);
  });

  it('deve validar a nota real public/nfc.jpeg (Supermercados BH - ES) com 13 itens e R$ 168,68', () => {
    // 1. Valida QR Code decodificado de public/nfc.jpeg
    const qrValidation = validateReceiptQrCode(PUBLIC_NFC_TEST_QR_URL);
    assert.equal(qrValidation.valid, true);
    assert.equal(qrValidation.kind, 'nfce_url');
    assert.equal(qrValidation.accessKey, PUBLIC_NFC_TEST_ACCESS_KEY);

    const meta = decodeNfceAccessKey(PUBLIC_NFC_TEST_ACCESS_KEY);
    assert.ok(meta);
    assert.equal(meta.ufSigla, 'ES');
    assert.equal(meta.cnpjFormatted, '04.641.376/0307-10');
    assert.equal(meta.series, '8');
    assert.equal(meta.invoiceNumber, '222891');

    // 2. Valida extração dos 13 produtos reais de public/nfc.jpeg
    const parsed = parseSefazPlainText(PUBLIC_NFC_TEST_SEFAZ_TEXT);
    assert.equal(parsed.storeName, 'SUPERMERCADOS BH COM. DE ALIMENTOS S.A');
    assert.equal(parsed.date, '2026-10-31');
    assert.equal(parsed.accessKey, PUBLIC_NFC_TEST_ACCESS_KEY);
    assert.equal(parsed.totalAmount, 168.68);
    assert.equal(parsed.items.length, 13);
    assert.equal(parsed.items[0].name, 'CHANT M AMEL 1L');
    assert.equal(parsed.items[0].unitPrice, 25.98);
    assert.equal(parsed.items[2].name, 'PA BOV MOIDA RESF');
    assert.equal(parsed.items[2].quantity, 0.954);
    assert.equal(parsed.items[2].unit, 'KG');
    assert.equal(parsed.items[2].totalPrice, 38.06);
    assert.ok(PUBLIC_NFC_JPEG_BASE64.length > 100000);
  });

  it('deve rejeitar códigos de barras 1D de produtos e QR Codes Pix durante leitura real da câmera', async () => {
    const pixValidation = validateReceiptQrCode(
      '00020126580014BR.GOV.BCB.PIX0136123e4567-e89b-12d3-a456-426614174000'
    );
    assert.equal(pixValidation.valid, false);
    assert.ok(pixValidation.reason?.includes('Pix'));

    const eanValidation = validateReceiptQrCode('7891000100103');
    assert.equal(eanValidation.valid, false);

    await assert.rejects(
      () => parseNfceQrCode('7891000100103', { allowDemoFallback: false }),
      /código/i
    );
  });

  it('NUNCA deve injetar itens fictícios quando um QR Code real (SAT ou SEFAZ com CAPTCHA) não retornar HTML', async () => {
    // 1. Simula QR Code de CF-e SAT real (São Paulo)
    const satQr =
      '35261061585865000151590009876540012341234567|20261031191500|89.45|12345678901|ASSINATURA_SAT';
    const satResult = await parseNfceQrCode(satQr, {
      allowDemoFallback: false,
    });

    assert.equal(satResult.requiresPhotoFallback, true);
    assert.equal(satResult.items.length, 0);
    assert.equal(satResult.totalAmount, 89.45);
    assert.equal(satResult.date, '2026-10-31');
    assert.equal(satResult.ufSigla, 'SP');

    // 2. Simula chave de 44 dígitos sem HTML público em modo real
    const keyOnlyResult = await parseNfceQrCode(
      '31261011222333000144650010000005551000005559',
      { allowDemoFallback: false }
    );
    assert.equal(keyOnlyResult.requiresPhotoFallback, true);
    assert.equal(keyOnlyResult.items.length, 0);
    assert.equal(keyOnlyResult.ufSigla, 'MG');
  });

  it('deve garantir que todos os itens extraídos possuem preços e quantidades válidos no modo demo', async () => {
    const result = await parseNfceQrCode(
      'https://sefaz.sp.gov.br/nfce?p=invalid',
      { allowDemoFallback: true }
    );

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
