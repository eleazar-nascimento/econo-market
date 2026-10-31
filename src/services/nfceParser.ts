export interface ScannedInvoiceItem {
  id: string;
  name: string;
  barcode?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  previousPrice?: number;
}

export interface ScannedInvoiceResult {
  storeName: string;
  date: string;
  totalAmount: number;
  accessKey?: string;
  origin: 'qr_nfce' | 'ocr_photo';
  items: ScannedInvoiceItem[];
}

/**
 * Faz a extração e parsing dos dados a partir do QR Code da NFC-e (SEFAZ).
 * O QR Code normalmente contém uma URL como:
 * https://www.fazenda.sp.gov.br/nfce/qrcode?p=35261012345678000190650010000001231000001234|2|1|1|...
 */
export async function parseNfceQrCode(qrData: string): Promise<ScannedInvoiceResult> {
  // Extrai chave de acesso caso esteja nos parâmetros
  let accessKey = '';
  const matchKey = qrData.match(/[0-9]{44}/);
  if (matchKey) {
    accessKey = matchKey[0];
  }

  // Simulação / Estrutura de dados extraída da nota fiscal para demonstração inicial e offline
  // Em produção, isso consulta a URL da SEFAZ estadual correspondente ou serviço de extração
  return {
    storeName: 'Supermercado Pão & Cia',
    date: new Date().toISOString().split('T')[0],
    totalAmount: 184.40,
    accessKey: accessKey || '35261045612378900019650010000045611000004562',
    origin: 'qr_nfce',
    items: [
      {
        id: '1',
        name: 'Arroz Tipo 1 Camil 5kg',
        barcode: '7896006711124',
        quantity: 1,
        unit: 'UN',
        unitPrice: 29.90,
        totalPrice: 29.90,
        previousPrice: 32.50, // Baixou (-8%)
      },
      {
        id: '2',
        name: 'Feijão Carioca Kicaldo 1kg',
        barcode: '7896006722235',
        quantity: 2,
        unit: 'UN',
        unitPrice: 7.90,
        totalPrice: 15.80,
        previousPrice: 7.50, // Subiu (+5.3%)
      },
      {
        id: '3',
        name: 'Leite Integral Piracanjuba 1L',
        barcode: '7898215150015',
        quantity: 6,
        unit: 'UN',
        unitPrice: 4.89,
        totalPrice: 29.34,
        previousPrice: 5.49, // Baixou (-10.9%)
      },
      {
        id: '4',
        name: 'Azeite de Oliva Extra Virgem 500ml',
        barcode: '7891234567890',
        quantity: 1,
        unit: 'UN',
        unitPrice: 42.90,
        totalPrice: 42.90,
        previousPrice: 36.90, // Subiu (+16.3%)
      },
      {
        id: '5',
        name: 'Detergente Líquido Ypê 500ml',
        barcode: '7891022101015',
        quantity: 4,
        unit: 'UN',
        unitPrice: 2.79,
        totalPrice: 11.16,
        previousPrice: 2.79, // Estável
      },
      {
        id: '6',
        name: 'Sabão em Pó Omo Lavagem Perfeita 1.6kg',
        barcode: '7891030012345',
        quantity: 1,
        unit: 'UN',
        unitPrice: 28.90,
        totalPrice: 28.90,
        previousPrice: 29.90, // Leve queda
      },
      {
        id: '7',
        name: 'Banana Prata',
        quantity: 1.8,
        unit: 'KG',
        unitPrice: 8.90,
        totalPrice: 16.02,
        previousPrice: 7.50, // Subiu (+18.7%)
      },
      {
        id: '8',
        name: 'Café Torrado e Moído Pilão 500g',
        barcode: '7891000100012',
        quantity: 1,
        unit: 'UN',
        unitPrice: 19.38,
        totalPrice: 19.38,
        previousPrice: 17.90, // Subiu
      },
    ],
  };
}

