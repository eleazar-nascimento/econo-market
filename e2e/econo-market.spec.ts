import { test, expect } from '@playwright/test';

test.describe('EconoMarket App - E2E Web / Mobile Viewport', () => {
  test('deve navegar entre Minha Lista, Comparativo, Escanear e Histórico (Dashboard + Comprovantes)', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Tela Inicial: Minha Lista (Novembro / 2026)
    await expect(page.getByText('Novembro / 2026')).toBeVisible();
    await expect(page.getByText('Itens no Carrinho')).toBeVisible();

    // 2. Navega para Comparativo de Meses
    await page.getByText('Comparativo').click();
    await expect(page.getByText('Comparativo de Meses')).toBeVisible();
    await expect(page.getByText('Economia Achada')).toBeVisible();

    // 3. Navega para Escanear Nota Fiscal
    await page.getByText('Escanear').click();
    await expect(page.getByText('Escanear Nota Fiscal')).toBeVisible();
    await expect(page.getByTestId('mode-qr')).toBeVisible();
    await expect(page.getByTestId('mode-photo')).toBeVisible();

    // 4. Navega para Histórico & Comprovantes
    await page.getByText('Histórico').click();
    await expect(page.getByText('Evolução dos Últimos 6 Meses')).toBeVisible();
    await expect(page.getByText('Raio-X de Preço por Produto')).toBeVisible();

    // 5. Clica na aba Comprovantes e abre o Modal de um cupom fiscal
    await page.getByTestId('tab-receipts').click();
    await expect(page.getByText('Supermercado Pão & Cia')).toBeVisible();
    await page.getByTestId('receipt-card-h-1').click();
    await expect(page.getByText('Detalhes da Compra')).toBeVisible();
    await expect(
      page.getByText('Clonar esta Cesta para a Lista Atual')
    ).toBeVisible();
  });
});

