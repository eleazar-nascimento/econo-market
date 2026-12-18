import { create } from 'zustand';
import type { ShoppingItemUI } from '../components/ShoppingListItemCard';
import type { ScannedInvoiceResult } from '../services/nfceParser';
import {
  type CanonicalCatalogEntry,
  type ProductAliasRecord,
  normalizePdvDescription,
  resolveCanonicalProduct,
} from '../services/productNormalizer.ts';

export interface MonthRecord {
  id: string; // '2026-11'
  label: string; // 'Novembro / 2026'
  shortLabel: string; // 'Nov/26'
  monthIndex: number;
  year: number;
  totalAmount: number;
  status: 'active' | 'completed';
  itemsCount: number;
  savingsVsPrevious?: number;
  categoriesBreakdown: {
    name: string;
    amount: number;
    percent: number;
    color: string;
  }[];
}

export interface PurchaseItemDetail {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  category: string;
  barcode?: string;
  previousPrice?: number;
}

export interface HistoricalPurchase {
  id: string;
  monthId: string;
  storeName: string;
  date: string;
  total: number;
  itemsCount: number;
  origin: 'qr_nfce' | 'ocr_photo' | 'manual';
  nfeAccessKey?: string;
  savingsComparedToPrevious?: number;
  items: PurchaseItemDetail[];
}

export interface TrackedProductPrice {
  name: string;
  category: string;
  unit: string;
  history: {
    monthId: string;
    monthLabel: string;
    price: number;
  }[];
  currentPrice: number;
  lowestPrice: number;
  highestPrice: number;
  priceTrendPercent: number;
}

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

/**
 * Retorna o ID no formato 'YYYY-MM' do mês atual em tempo real (100% dinâmico).
 */
export function getCurrentYearMonthId(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Retorna o ID do mês anterior no formato 'YYYY-MM'.
 */
export function getPreviousYearMonthId(monthId?: string): string {
  const [yStr, mStr] = (monthId || getCurrentYearMonthId()).split('-');
  let y = Number(yStr) || new Date().getFullYear();
  let m = Number(mStr) || new Date().getMonth() + 1;
  m -= 1;
  if (m < 1) {
    m = 12;
    y -= 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
}

/**
 * Retorna os metadados textuais e numéricos de qualquer mês no formato 'YYYY-MM'.
 */
export function getMonthMetadata(monthId: string): {
  id: string;
  label: string;
  shortLabel: string;
  monthIndex: number;
  year: number;
} {
  const [yStr, mStr] = monthId.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const monthIndex = Number(mStr) || (new Date().getMonth() + 1);
  const fullName = MONTH_NAMES[(monthIndex - 1 + 12) % 12] || 'Mês';
  const shortLabel = fullName.slice(0, 3);
  return {
    id: monthId,
    label: `${fullName} / ${year}`,
    shortLabel,
    monthIndex,
    year,
  };
}

/**
 * Gera dinamicamente os meses disponíveis para seleção e upload de notas fiscais,
 * calculados a partir da data atual (próximo mês + meses anteriores).
 */
export function generateDynamicMonths(
  count = 12,
  referenceDate = new Date()
): {
  id: string;
  label: string;
  shortLabel: string;
  monthIndex: number;
  year: number;
}[] {
  const list: ReturnType<typeof getMonthMetadata>[] = [];
  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth(); // 0-indexed

  // Próximo mês + meses anteriores (totalizando count meses)
  for (let offset = 1; offset >= -(count - 2); offset--) {
    const d = new Date(refYear, refMonth + offset, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    list.push(getMonthMetadata(`${y}-${m}`));
  }

  return list.sort((a, b) => b.id.localeCompare(a.id));
}

export const AVAILABLE_TARGET_MONTHS = generateDynamicMonths(12);

interface ShoppingState {
  // Mês Selecionado para Navegação na Lista
  selectedMonthId: string;
  setSelectedMonthId: (id: string) => void;

  // Mês de Destino Pré-Selecionado no Scanner para Subir a Nota Fiscal
  targetScanMonthId: string;
  setTargetScanMonthId: (id: string) => void;

  // Meses Selecionados para o Comparativo Flexível
  comparisonMonthAId: string;
  comparisonMonthBId: string;
  setComparisonMonths: (monthA: string, monthB: string) => void;

  // Lista Ativa do Mês Atual (Novembro / 2026)
  items: ShoppingItemUI[];
  activeMonth: string;
  previousMonth: string;
  previousMonthTotal: number;

  // Compra Selecionada para Detalhes / Modal
  selectedPurchase: HistoricalPurchase | null;
  setSelectedPurchase: (purchase: HistoricalPurchase | null) => void;

  // Registros Históricos de Meses e Compras
  isDemoData: boolean;
  months: MonthRecord[];
  purchases: HistoricalPurchase[];
  trackedProducts: TrackedProductPrice[];
  productAliases: ProductAliasRecord[];

  // Ações da Lista e Banco de Dados
  toggleCheck: (id: string) => void;
  addItem: (item: Omit<ShoppingItemUI, 'id' | 'isChecked'>) => void;
  removeItem: (id: string) => void;
  clearChecked: () => void;
  registerProductAlias: (alias: {
    rawName: string;
    canonicalName: string;
    unit: string;
    storeName?: string;
    storeCnpj?: string;
    confidence?: number;
  }) => void;
  importScannedInvoice: (
    result: ScannedInvoiceResult,
    targetMonthId?: string
  ) => void;
  clonePreviousMonthList: () => void;
  cloneSpecificMonthList: (monthId: string) => void;
  resetAllData: () => void;
  restoreDemoData: () => void;

  // Getters & Métricas
  getCurrentTotal: () => number;
  getCheckedTotal: () => number;
  getCheckedCount: () => { checked: number; total: number };
  getMonthById: (id: string) => MonthRecord | undefined;
  getPurchasesByMonth: (monthId: string) => HistoricalPurchase[];
  getMonthlyAverages: () => { average: number; highestMonth: MonthRecord; lowestMonth: MonthRecord };
  getCanonicalCatalog: () => CanonicalCatalogEntry[];
}

// Histórico de 6 meses de Cesta Básica
const MONTHS_DATA: MonthRecord[] = [
  {
    id: '2026-11',
    label: 'Novembro / 2026',
    shortLabel: 'Nov',
    monthIndex: 11,
    year: 2026,
    totalAmount: 289.30,
    status: 'active',
    itemsCount: 8,
    savingsVsPrevious: -23.10, // -7.4% mais barato que outubro
    categoriesBreakdown: [
      { name: 'Mercearia', amount: 128.50, percent: 44.4, color: '#059669' },
      { name: 'Laticínios', amount: 58.68, percent: 20.3, color: '#0284C7' },
      { name: 'Limpeza', amount: 51.06, percent: 17.6, color: '#7C3AED' },
      { name: 'Matinais', amount: 38.76, percent: 13.4, color: '#D97706' },
      { name: 'Hortifruti', amount: 12.30, percent: 4.3, color: '#10B981' },
    ],
  },
  {
    id: '2026-10',
    label: 'Outubro / 2026',
    shortLabel: 'Out',
    monthIndex: 10,
    year: 2026,
    totalAmount: 312.40,
    status: 'completed',
    itemsCount: 8,
    savingsVsPrevious: -24.80, // -7.3% vs setembro
    categoriesBreakdown: [
      { name: 'Mercearia', amount: 136.80, percent: 43.8, color: '#059669' },
      { name: 'Laticínios', amount: 65.88, percent: 21.1, color: '#0284C7' },
      { name: 'Limpeza', amount: 53.80, percent: 17.2, color: '#7C3AED' },
      { name: 'Matinais', amount: 35.80, percent: 11.5, color: '#D97706' },
      { name: 'Hortifruti', amount: 20.12, percent: 6.4, color: '#10B981' },
    ],
  },
  {
    id: '2026-09',
    label: 'Setembro / 2026',
    shortLabel: 'Set',
    monthIndex: 9,
    year: 2026,
    totalAmount: 337.20,
    status: 'completed',
    itemsCount: 11,
    savingsVsPrevious: 18.50, // +5.8% vs agosto (mês com inflação)
    categoriesBreakdown: [
      { name: 'Mercearia', amount: 148.20, percent: 44.0, color: '#059669' },
      { name: 'Laticínios', amount: 68.40, percent: 20.3, color: '#0284C7' },
      { name: 'Limpeza', amount: 62.10, percent: 18.4, color: '#7C3AED' },
      { name: 'Matinais', amount: 38.50, percent: 11.4, color: '#D97706' },
      { name: 'Hortifruti', amount: 20.00, percent: 5.9, color: '#10B981' },
    ],
  },
  {
    id: '2026-08',
    label: 'Agosto / 2026',
    shortLabel: 'Ago',
    monthIndex: 8,
    year: 2026,
    totalAmount: 318.70,
    status: 'completed',
    itemsCount: 14,
    savingsVsPrevious: -26.40,
    categoriesBreakdown: [
      { name: 'Mercearia', amount: 142.10, percent: 44.6, color: '#059669' },
      { name: 'Laticínios', amount: 64.90, percent: 20.4, color: '#0284C7' },
      { name: 'Limpeza', amount: 58.40, percent: 18.3, color: '#7C3AED' },
      { name: 'Matinais', amount: 34.10, percent: 10.7, color: '#D97706' },
      { name: 'Hortifruti', amount: 19.20, percent: 6.0, color: '#10B981' },
    ],
  },
  {
    id: '2026-07',
    label: 'Julho / 2026',
    shortLabel: 'Jul',
    monthIndex: 7,
    year: 2026,
    totalAmount: 345.10,
    status: 'completed',
    itemsCount: 12,
    savingsVsPrevious: 15.30,
    categoriesBreakdown: [
      { name: 'Mercearia', amount: 155.00, percent: 44.9, color: '#059669' },
      { name: 'Laticínios', amount: 71.20, percent: 20.6, color: '#0284C7' },
      { name: 'Limpeza', amount: 63.80, percent: 18.5, color: '#7C3AED' },
      { name: 'Matinais', amount: 36.10, percent: 10.5, color: '#D97706' },
      { name: 'Hortifruti', amount: 19.00, percent: 5.5, color: '#10B981' },
    ],
  },
  {
    id: '2026-06',
    label: 'Junho / 2026',
    shortLabel: 'Jun',
    monthIndex: 6,
    year: 2026,
    totalAmount: 329.80,
    status: 'completed',
    itemsCount: 10,
    savingsVsPrevious: 0,
    categoriesBreakdown: [
      { name: 'Mercearia', amount: 145.20, percent: 44.0, color: '#059669' },
      { name: 'Laticínios', amount: 66.80, percent: 20.3, color: '#0284C7' },
      { name: 'Limpeza', amount: 60.50, percent: 18.3, color: '#7C3AED' },
      { name: 'Matinais', amount: 37.30, percent: 11.3, color: '#D97706' },
      { name: 'Hortifruti', amount: 20.00, percent: 6.1, color: '#10B981' },
    ],
  },
];

// Compras e Cupons Fiscais Registrados com itens detalhados
const PURCHASES_DATA: HistoricalPurchase[] = [
  {
    id: 'h-1',
    monthId: '2026-10',
    storeName: 'Supermercado Pão & Cia',
    date: '28/10/2026',
    total: 312.40,
    itemsCount: 8,
    origin: 'qr_nfce',
    nfeAccessKey: '35261012345678000190650010000001231000001234',
    savingsComparedToPrevious: -24.80,
    items: [
      { id: 'p1-1', name: 'Arroz Tipo 1 Camil 5kg', quantity: 1, unit: 'UN', unitPrice: 32.50, totalPrice: 32.50, category: 'Mercearia', barcode: '7896006711124', previousPrice: 33.90 },
      { id: 'p1-2', name: 'Feijão Carioca Kicaldo 1kg', quantity: 2, unit: 'UN', unitPrice: 7.50, totalPrice: 15.00, category: 'Mercearia', barcode: '7896006722235', previousPrice: 7.20 },
      { id: 'p1-3', name: 'Leite Integral Piracanjuba 1L', quantity: 12, unit: 'UN', unitPrice: 5.49, totalPrice: 65.88, category: 'Laticínios', barcode: '7898215150015', previousPrice: 5.39 },
      { id: 'p1-4', name: 'Azeite de Oliva Extra Virgem 500ml', quantity: 1, unit: 'UN', unitPrice: 36.90, totalPrice: 36.90, category: 'Mercearia', barcode: '7891234567890', previousPrice: 35.90 },
      { id: 'p1-5', name: 'Café Torrado Pilão 500g', quantity: 2, unit: 'UN', unitPrice: 17.90, totalPrice: 35.80, category: 'Matinais', barcode: '7891000100012', previousPrice: 17.50 },
      { id: 'p1-6', name: 'Sabão Líquido Omo 3L', quantity: 1, unit: 'UN', unitPrice: 39.90, totalPrice: 39.90, category: 'Limpeza', barcode: '7891030012345', previousPrice: 41.90 },
      { id: 'p1-7', name: 'Detergente Ypê 500ml', quantity: 5, unit: 'UN', unitPrice: 2.78, totalPrice: 13.90, category: 'Limpeza', barcode: '7891022101015', previousPrice: 2.79 },
      { id: 'p1-8', name: 'Banana Prata', quantity: 2.5, unit: 'KG', unitPrice: 8.04, totalPrice: 20.12, category: 'Hortifruti', previousPrice: 7.90 },
    ],
  },
  {
    id: 'h-2',
    monthId: '2026-09',
    storeName: 'Carrefour Hipermercado',
    date: '27/09/2026',
    total: 337.20,
    itemsCount: 11,
    origin: 'qr_nfce',
    nfeAccessKey: '35260945612378900019650010000045611000004562',
    savingsComparedToPrevious: 18.50,
    items: [
      { id: 'p2-1', name: 'Arroz Tipo 1 Camil 5kg', quantity: 1, unit: 'UN', unitPrice: 33.90, totalPrice: 33.90, category: 'Mercearia', barcode: '7896006711124' },
      { id: 'p2-2', name: 'Feijão Carioca Kicaldo 1kg', quantity: 2, unit: 'UN', unitPrice: 7.20, totalPrice: 14.40, category: 'Mercearia', barcode: '7896006722235' },
      { id: 'p2-3', name: 'Leite Integral Piracanjuba 1L', quantity: 12, unit: 'UN', unitPrice: 5.39, totalPrice: 64.68, category: 'Laticínios', barcode: '7898215150015' },
      { id: 'p2-4', name: 'Azeite de Oliva Extra Virgem 500ml', quantity: 1, unit: 'UN', unitPrice: 35.90, totalPrice: 35.90, category: 'Mercearia', barcode: '7891234567890' },
      { id: 'p2-5', name: 'Café Torrado Pilão 500g', quantity: 2, unit: 'UN', unitPrice: 17.50, totalPrice: 35.00, category: 'Matinais', barcode: '7891000100012' },
      { id: 'p2-6', name: 'Sabão Líquido Omo 3L', quantity: 1, unit: 'UN', unitPrice: 41.90, totalPrice: 41.90, category: 'Limpeza', barcode: '7891030012345' },
      { id: 'p2-7', name: 'Detergente Ypê 500ml', quantity: 4, unit: 'UN', unitPrice: 2.79, totalPrice: 11.16, category: 'Limpeza', barcode: '7891022101015' },
      { id: 'p2-8', name: 'Banana Prata', quantity: 2.5, unit: 'KG', unitPrice: 8.00, totalPrice: 20.00, category: 'Hortifruti' },
      { id: 'p2-9', name: 'Manteiga Extra Aviação 200g', quantity: 1, unit: 'UN', unitPrice: 14.90, totalPrice: 14.90, category: 'Laticínios' },
      { id: 'p2-10', name: 'Macarrão Espaguete Barilla 500g', quantity: 3, unit: 'UN', unitPrice: 5.29, totalPrice: 15.87, category: 'Mercearia' },
      { id: 'p2-11', name: 'Óleo de Soja Liza 900ml', quantity: 2, unit: 'UN', unitPrice: 7.49, totalPrice: 14.98, category: 'Mercearia' },
    ],
  },
  {
    id: 'h-3',
    monthId: '2026-08',
    storeName: 'Atacadão Assaí',
    date: '29/08/2026',
    total: 318.70,
    itemsCount: 14,
    origin: 'ocr_photo',
    savingsComparedToPrevious: -26.40,
    items: [
      { id: 'p3-1', name: 'Arroz Tipo 1 Camil 5kg', quantity: 1, unit: 'UN', unitPrice: 32.90, totalPrice: 32.90, category: 'Mercearia' },
      { id: 'p3-2', name: 'Feijão Carioca Kicaldo 1kg', quantity: 2, unit: 'UN', unitPrice: 6.99, totalPrice: 13.98, category: 'Mercearia' },
      { id: 'p3-3', name: 'Leite Integral Piracanjuba 1L', quantity: 12, unit: 'UN', unitPrice: 5.19, totalPrice: 62.28, category: 'Laticínios' },
      { id: 'p3-4', name: 'Azeite de Oliva Extra Virgem 500ml', quantity: 1, unit: 'UN', unitPrice: 34.90, totalPrice: 34.90, category: 'Mercearia' },
      { id: 'p3-5', name: 'Café Torrado Pilão 500g', quantity: 2, unit: 'UN', unitPrice: 16.90, totalPrice: 33.80, category: 'Matinais' },
      { id: 'p3-6', name: 'Sabão em Pó Omo 1.6kg', quantity: 1, unit: 'UN', unitPrice: 28.50, totalPrice: 28.50, category: 'Limpeza' },
      { id: 'p3-7', name: 'Detergente Ypê 500ml', quantity: 6, unit: 'UN', unitPrice: 2.69, totalPrice: 16.14, category: 'Limpeza' },
      { id: 'p3-8', name: 'Banana Prata', quantity: 2.5, unit: 'KG', unitPrice: 7.68, totalPrice: 19.20, category: 'Hortifruti' },
    ],
  },
  {
    id: 'h-4',
    monthId: '2026-07',
    storeName: 'Supermercado Pão & Cia',
    date: '30/07/2026',
    total: 345.10,
    itemsCount: 12,
    origin: 'qr_nfce',
    nfeAccessKey: '35260799887766554433221100998877665544332211',
    savingsComparedToPrevious: 15.30,
    items: [
      { id: 'p4-1', name: 'Arroz Tipo 1 Camil 5kg', quantity: 1, unit: 'UN', unitPrice: 33.50, totalPrice: 33.50, category: 'Mercearia' },
      { id: 'p4-2', name: 'Leite Integral Piracanjuba 1L', quantity: 12, unit: 'UN', unitPrice: 4.99, totalPrice: 59.88, category: 'Laticínios' },
      { id: 'p4-3', name: 'Azeite de Oliva Extra Virgem 500ml', quantity: 1, unit: 'UN', unitPrice: 34.90, totalPrice: 34.90, category: 'Mercearia' },
      { id: 'p4-4', name: 'Café Torrado Pilão 500g', quantity: 2, unit: 'UN', unitPrice: 16.50, totalPrice: 33.00, category: 'Matinais' },
    ],
  },
  {
    id: 'h-5',
    monthId: '2026-06',
    storeName: 'Carrefour Hipermercado',
    date: '28/06/2026',
    total: 329.80,
    itemsCount: 10,
    origin: 'qr_nfce',
    items: [
      { id: 'p5-1', name: 'Arroz Tipo 1 Camil 5kg', quantity: 1, unit: 'UN', unitPrice: 31.90, totalPrice: 31.90, category: 'Mercearia' },
      { id: 'p5-2', name: 'Leite Integral Piracanjuba 1L', quantity: 12, unit: 'UN', unitPrice: 4.69, totalPrice: 56.28, category: 'Laticínios' },
      { id: 'p5-3', name: 'Azeite de Oliva Extra Virgem 500ml', quantity: 1, unit: 'UN', unitPrice: 32.90, totalPrice: 32.90, category: 'Mercearia' },
      { id: 'p5-4', name: 'Café Torrado Pilão 500g', quantity: 2, unit: 'UN', unitPrice: 15.90, totalPrice: 31.80, category: 'Matinais' },
    ],
  },
];

// Curva Histórica de Preços dos Principais Produtos (Últimos 6 meses)
const TRACKED_PRODUCTS_DATA: TrackedProductPrice[] = [
  {
    name: 'Leite Integral Piracanjuba 1L',
    category: 'Laticínios',
    unit: 'UN',
    currentPrice: 4.89,
    lowestPrice: 4.69,
    highestPrice: 5.49,
    priceTrendPercent: -10.9, // Caiu vs outubro
    history: [
      { monthId: '2026-06', monthLabel: 'Jun', price: 4.69 },
      { monthId: '2026-07', monthLabel: 'Jul', price: 4.99 },
      { monthId: '2026-08', monthLabel: 'Ago', price: 5.19 },
      { monthId: '2026-09', monthLabel: 'Set', price: 5.39 },
      { monthId: '2026-10', monthLabel: 'Out', price: 5.49 },
      { monthId: '2026-11', monthLabel: 'Nov', price: 4.89 },
    ],
  },
  {
    name: 'Azeite de Oliva Extra Virgem 500ml',
    category: 'Mercearia',
    unit: 'UN',
    currentPrice: 42.90,
    lowestPrice: 32.90,
    highestPrice: 42.90,
    priceTrendPercent: 16.3, // Disparou em Novembro
    history: [
      { monthId: '2026-06', monthLabel: 'Jun', price: 32.90 },
      { monthId: '2026-07', monthLabel: 'Jul', price: 34.90 },
      { monthId: '2026-08', monthLabel: 'Ago', price: 34.90 },
      { monthId: '2026-09', monthLabel: 'Set', price: 35.90 },
      { monthId: '2026-10', monthLabel: 'Out', price: 36.90 },
      { monthId: '2026-11', monthLabel: 'Nov', price: 42.90 },
    ],
  },
  {
    name: 'Arroz Tipo 1 Camil 5kg',
    category: 'Mercearia',
    unit: 'UN',
    currentPrice: 29.90,
    lowestPrice: 29.90,
    highestPrice: 33.90,
    priceTrendPercent: -8.0, // Caiu
    history: [
      { monthId: '2026-06', monthLabel: 'Jun', price: 31.90 },
      { monthId: '2026-07', monthLabel: 'Jul', price: 33.50 },
      { monthId: '2026-08', monthLabel: 'Ago', price: 32.90 },
      { monthId: '2026-09', monthLabel: 'Set', price: 33.90 },
      { monthId: '2026-10', monthLabel: 'Out', price: 32.50 },
      { monthId: '2026-11', monthLabel: 'Nov', price: 29.90 },
    ],
  },
  {
    name: 'Café Torrado Pilão 500g',
    category: 'Matinais',
    unit: 'UN',
    currentPrice: 19.38,
    lowestPrice: 15.90,
    highestPrice: 19.38,
    priceTrendPercent: 8.3, // Subiu
    history: [
      { monthId: '2026-06', monthLabel: 'Jun', price: 15.90 },
      { monthId: '2026-07', monthLabel: 'Jul', price: 16.50 },
      { monthId: '2026-08', monthLabel: 'Ago', price: 16.90 },
      { monthId: '2026-09', monthLabel: 'Set', price: 17.50 },
      { monthId: '2026-10', monthLabel: 'Out', price: 17.90 },
      { monthId: '2026-11', monthLabel: 'Nov', price: 19.38 },
    ],
  },
  {
    name: 'Feijão Carioca Kicaldo 1kg',
    category: 'Mercearia',
    unit: 'UN',
    currentPrice: 7.90,
    lowestPrice: 6.99,
    highestPrice: 7.90,
    priceTrendPercent: 5.3,
    history: [
      { monthId: '2026-06', monthLabel: 'Jun', price: 7.10 },
      { monthId: '2026-07', monthLabel: 'Jul', price: 7.20 },
      { monthId: '2026-08', monthLabel: 'Ago', price: 6.99 },
      { monthId: '2026-09', monthLabel: 'Set', price: 7.20 },
      { monthId: '2026-10', monthLabel: 'Out', price: 7.50 },
      { monthId: '2026-11', monthLabel: 'Nov', price: 7.90 },
    ],
  },
  {
    name: 'Detergente Líquido Ypê 500ml',
    category: 'Limpeza',
    unit: 'UN',
    currentPrice: 2.79,
    lowestPrice: 2.69,
    highestPrice: 2.79,
    priceTrendPercent: 0,
    history: [
      { monthId: '2026-06', monthLabel: 'Jun', price: 2.69 },
      { monthId: '2026-07', monthLabel: 'Jul', price: 2.69 },
      { monthId: '2026-08', monthLabel: 'Ago', price: 2.69 },
      { monthId: '2026-09', monthLabel: 'Set', price: 2.79 },
      { monthId: '2026-10', monthLabel: 'Out', price: 2.79 },
      { monthId: '2026-11', monthLabel: 'Nov', price: 2.79 },
    ],
  },
];

const INITIAL_ITEMS: ShoppingItemUI[] = [
  {
    id: '1',
    name: 'Arroz Camil Tipo 1 5kg',
    quantity: 1,
    unit: 'UN',
    price: 29.90,
    previousPrice: 32.50, // -8.0% (Economia)
    isChecked: false,
    category: 'Mercearia',
  },
  {
    id: '2',
    name: 'Feijão Carioca Kicaldo 1kg',
    quantity: 2,
    unit: 'UN',
    price: 7.90,
    previousPrice: 7.50, // +5.3% (Subiu)
    isChecked: false,
    category: 'Mercearia',
  },
  {
    id: '3',
    name: 'Leite Integral Piracanjuba 1L',
    quantity: 12,
    unit: 'UN',
    price: 4.89,
    previousPrice: 5.49, // -10.9% (Economia)
    isChecked: true,
    category: 'Laticínios',
  },
  {
    id: '4',
    name: 'Azeite de Oliva Extra Virgem 500ml',
    quantity: 1,
    unit: 'UN',
    price: 42.90,
    previousPrice: 36.90, // +16.3% (Subiu de preço!)
    isChecked: false,
    category: 'Mercearia',
  },
  {
    id: '5',
    name: 'Café Torrado Pilão 500g',
    quantity: 2,
    unit: 'UN',
    price: 19.38,
    previousPrice: 17.90, // +8.3% (Subiu)
    isChecked: true,
    category: 'Matinais',
  },
  {
    id: '6',
    name: 'Sabão Líquido Omo 3L',
    quantity: 1,
    unit: 'UN',
    price: 39.90,
    previousPrice: 39.90, // Estável
    isChecked: false,
    category: 'Limpeza',
  },
  {
    id: '7',
    name: 'Banana Prata',
    quantity: 2,
    unit: 'KG',
    price: 8.90,
    previousPrice: 7.50, // +18.7% (Subiu)
    isChecked: false,
    category: 'Hortifruti',
  },
  {
    id: '8',
    name: 'Detergente Ypê 500ml',
    quantity: 4,
    unit: 'UN',
    price: 2.79,
    previousPrice: 2.79, // Estável
    isChecked: true,
    category: 'Limpeza',
  },
];

export const useShoppingStore = create<ShoppingState>((set, get) => {
  const defaultCurrentId = getCurrentYearMonthId();
  const defaultPrevId = getPreviousYearMonthId(defaultCurrentId);
  const defaultCurrentMeta = getMonthMetadata(defaultCurrentId);
  const defaultPrevMeta = getMonthMetadata(defaultPrevId);
  const emptyInitialMonth: MonthRecord = {
    id: defaultCurrentId,
    label: defaultCurrentMeta.label,
    shortLabel: defaultCurrentMeta.shortLabel,
    monthIndex: defaultCurrentMeta.monthIndex,
    year: defaultCurrentMeta.year,
    totalAmount: 0,
    status: 'active',
    itemsCount: 0,
    savingsVsPrevious: 0,
    categoriesBreakdown: [],
  };

  return {
    selectedMonthId: defaultCurrentId,
    setSelectedMonthId: (id) => set({ selectedMonthId: id }),

    targetScanMonthId: defaultCurrentId,
    setTargetScanMonthId: (id) => set({ targetScanMonthId: id }),

    comparisonMonthAId: defaultCurrentId,
    comparisonMonthBId: defaultCurrentId,
    setComparisonMonths: (monthA, monthB) =>
      set({ comparisonMonthAId: monthA, comparisonMonthBId: monthB }),

    items: [],
    activeMonth: defaultCurrentMeta.label,
    previousMonth: defaultPrevMeta.label,
    previousMonthTotal: 0,

    selectedPurchase: null,
    setSelectedPurchase: (purchase) => set({ selectedPurchase: purchase }),

    isDemoData: false,
    months: [emptyInitialMonth],
    purchases: [],
    trackedProducts: [],
    productAliases: [],

    registerProductAlias: ({
      rawName,
      canonicalName,
      unit,
      storeName,
      storeCnpj,
      confidence = 1,
    }) => {
      const normalizedRawName = normalizePdvDescription(rawName);
      if (!normalizedRawName || !canonicalName.trim()) return;
      set((state) => {
        const filtered = state.productAliases.filter(
          (a) =>
            !(
              a.normalizedRawName === normalizedRawName &&
              (a.storeCnpj || '') === (storeCnpj || '') &&
              (a.storeName || '') === (storeName || '')
            )
        );
        return {
          productAliases: [
            {
              id: `alias-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              canonicalName: canonicalName.trim(),
              rawName: rawName.trim(),
              normalizedRawName,
              storeName,
              storeCnpj,
              unit: unit.toUpperCase(),
              confidence,
              createdAt: Date.now(),
            },
            ...filtered,
          ],
        };
      });
    },

    getCanonicalCatalog: () => {
      const state = get();
      const map = new Map<string, CanonicalCatalogEntry>();

      for (const p of state.purchases) {
        for (const item of p.items) {
          const key = `${normalizePdvDescription(item.name)}::${item.unit.toUpperCase()}`;
          if (!map.has(key)) {
            map.set(key, {
              name: item.name,
              unit: item.unit,
              barcode: item.barcode,
              lastPrice: item.unitPrice,
              category: item.category,
            });
          }
        }
      }

      for (const item of state.items) {
        const key = `${normalizePdvDescription(item.name)}::${item.unit.toUpperCase()}`;
        if (!map.has(key)) {
          map.set(key, {
            name: item.name,
            unit: item.unit,
            lastPrice: item.price,
            category: item.category,
          });
        }
      }

      return Array.from(map.values());
    },

    toggleCheck: (id: string) => {
      set((state) => ({
        items: state.items.map((item) =>
          item.id === id ? { ...item, isChecked: !item.isChecked } : item
        ),
      }));
    },

    addItem: (newItem) => {
      const id = Date.now().toString();
      set((state) => {
        const activeMonthId =
          state.months.find((m) => m.status === 'active')?.id ||
          getCurrentYearMonthId();
        const updatedItems = [
          {
            ...newItem,
            id,
            isChecked: false,
          },
          ...state.items,
        ];
        const newTotal = updatedItems.reduce(
          (acc, i) => acc + i.quantity * i.price,
          0
        );
        const updatedMonths = state.months.map((m) =>
          m.id === activeMonthId
            ? {
                ...m,
                totalAmount: Math.round(newTotal * 100) / 100,
                itemsCount: updatedItems.length,
              }
            : m
        );
        return {
          items: updatedItems,
          months: updatedMonths,
        };
      });
    },

    removeItem: (id: string) => {
      set((state) => {
        const activeMonthId =
          state.months.find((m) => m.status === 'active')?.id ||
          getCurrentYearMonthId();
        const updatedItems = state.items.filter((item) => item.id !== id);
        const newTotal = updatedItems.reduce(
          (acc, i) => acc + i.quantity * i.price,
          0
        );
        const updatedMonths = state.months.map((m) =>
          m.id === activeMonthId
            ? {
                ...m,
                totalAmount: Math.round(newTotal * 100) / 100,
                itemsCount: updatedItems.length,
              }
            : m
        );
        return {
          items: updatedItems,
          months: updatedMonths,
        };
      });
    },

    clearChecked: () => {
      set((state) => ({
        items: state.items.filter((item) => !item.isChecked),
      }));
    },

    importScannedInvoice: (
      result: ScannedInvoiceResult,
      targetMonthId?: string
    ) => {
      const stateSnapshot = get();
      const currentActiveId =
        stateSnapshot.months.find((m) => m.status === 'active')?.id ||
        getCurrentYearMonthId();
      const resolvedMonthId =
        targetMonthId ||
        result.targetMonthId ||
        stateSnapshot.selectedMonthId ||
        currentActiveId;
      const targetMeta = getMonthMetadata(resolvedMonthId);
      const currentShortLabel = targetMeta.shortLabel;

    // Procura preço anterior real na base histórica do usuário usando Produtos Canônicos + Aliases
    const catalog = stateSnapshot.getCanonicalCatalog();
    const resolveItemMatch = (
      name: string,
      unit: string,
      barcode?: string
    ) => {
      const resolution = resolveCanonicalProduct(
        {
          rawName: name,
          unit,
          barcode,
          storeName: result.storeName,
          storeCnpj: result.cnpjFormatted,
        },
        catalog,
        stateSnapshot.productAliases
      );

      const resolvedName = resolution.matched
        ? resolution.canonicalName
        : name;
      const normalizedTarget = normalizePdvDescription(resolvedName);

      // Prioriza compras de outros meses para comparação entre meses
      const otherMonthPurchases = stateSnapshot.purchases.filter(
        (p) => p.monthId !== resolvedMonthId
      );
      const searchPool =
        otherMonthPurchases.length > 0
          ? otherMonthPurchases
          : stateSnapshot.purchases;

      for (const purchase of searchPool) {
        for (const pi of purchase.items) {
          if (barcode && pi.barcode && pi.barcode === barcode && !barcode.startsWith('2')) {
            return { resolvedName, previousPrice: pi.unitPrice };
          }
          if (normalizePdvDescription(pi.name) === normalizedTarget) {
            return { resolvedName, previousPrice: pi.unitPrice };
          }
        }
      }
      for (const existing of stateSnapshot.items) {
        if (normalizePdvDescription(existing.name) === normalizedTarget) {
          return { resolvedName, previousPrice: existing.price };
        }
      }
      return {
        resolvedName,
        previousPrice: resolution.matchedEntry?.lastPrice,
      };
    };

    const enrichedScannedItems = result.items.map((i) => {
      const match = resolveItemMatch(i.name, i.unit, i.barcode);
      return {
        ...i,
        name: match.resolvedName,
        previousPrice: i.previousPrice ?? match.previousPrice,
      };
    });

    const newPurchase: HistoricalPurchase = {
      id: `purchase-${Date.now()}`,
      monthId: resolvedMonthId,
      storeName: result.storeName,
      date: result.date,
      total: result.totalAmount,
      itemsCount: enrichedScannedItems.length,
      origin: result.origin,
      nfeAccessKey: result.accessKey,
      items: enrichedScannedItems.map((i) => ({
        id: i.id || `item-${Math.random()}`,
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        unitPrice: i.unitPrice,
        totalPrice: i.totalPrice,
        category: 'Nota Fiscal',
        barcode: i.barcode,
        previousPrice: i.previousPrice,
      })),
    };

    const convertedItems: ShoppingItemUI[] = enrichedScannedItems.map(
      (scanned) => ({
        id: scanned.id || Date.now().toString() + Math.random(),
        name: scanned.name,
        quantity: scanned.quantity,
        unit: scanned.unit,
        price: scanned.unitPrice,
        previousPrice: scanned.previousPrice,
        isChecked: true,
        category: 'Nota Fiscal',
      })
    );

    set((state) => {
      const activeId =
        state.months.find((m) => m.status === 'active')?.id ||
        getCurrentYearMonthId();
      const shouldUpdateActiveItems =
        resolvedMonthId === activeId || state.items.length === 0;
      const updatedItems = shouldUpdateActiveItems
        ? [...convertedItems, ...state.items]
        : state.items;

      const allPurchases = [newPurchase, ...state.purchases];

      const activeItemsTotal = updatedItems.reduce(
        (acc, i) => acc + i.quantity * i.price,
        0
      );
      const monthPurchases = allPurchases.filter(
        (p) => p.monthId === resolvedMonthId
      );
      const monthPurchasesTotal = monthPurchases.reduce(
        (acc, p) => acc + p.total,
        0
      );
      const monthPurchasesCount = monthPurchases.reduce(
        (acc, p) => acc + p.itemsCount,
        0
      );

      const resolvedTotalForMonth =
        resolvedMonthId === activeId && shouldUpdateActiveItems
          ? Math.round(activeItemsTotal * 100) / 100
          : Math.round(monthPurchasesTotal * 100) / 100;

      const resolvedCountForMonth =
        resolvedMonthId === activeId && shouldUpdateActiveItems
          ? updatedItems.length
          : monthPurchasesCount;

      const monthExists = state.months.some((m) => m.id === resolvedMonthId);
      let updatedMonths: MonthRecord[];

      if (monthExists) {
        updatedMonths = state.months.map((m) =>
          m.id === resolvedMonthId
            ? {
                ...m,
                totalAmount: resolvedTotalForMonth,
                itemsCount: resolvedCountForMonth,
                categoriesBreakdown:
                  m.categoriesBreakdown.length > 0
                    ? m.categoriesBreakdown
                    : [
                        {
                          name: 'Nota Fiscal',
                          amount: resolvedTotalForMonth,
                          percent: 100,
                          color: '#059669',
                        },
                      ],
              }
            : m
        );
      } else {
        const createdMonth: MonthRecord = {
          id: targetMeta.id,
          label: targetMeta.label,
          shortLabel: targetMeta.shortLabel,
          monthIndex: targetMeta.monthIndex,
          year: targetMeta.year,
          totalAmount: resolvedTotalForMonth,
          status: resolvedMonthId === activeId ? 'active' : 'completed',
          itemsCount: resolvedCountForMonth,
          savingsVsPrevious: 0,
          categoriesBreakdown: [
            {
              name: 'Nota Fiscal',
              amount: resolvedTotalForMonth,
              percent: 100,
              color: '#059669',
            },
          ],
        };
        updatedMonths = [...state.months, createdMonth].sort((a, b) =>
          b.id.localeCompare(a.id)
        );
      }

      // Recalcula economia vs mês anterior na lista ordenada de meses
      updatedMonths = updatedMonths.map((m, idx) => {
        const olderMonth = updatedMonths[idx + 1];
        const diff =
          olderMonth && olderMonth.totalAmount > 0
            ? Math.round((m.totalAmount - olderMonth.totalAmount) * 100) / 100
            : m.savingsVsPrevious ?? 0;
        return {
          ...m,
          savingsVsPrevious: diff,
        };
      });

      // Atualiza também o Raio-X de produtos ordenado cronologicamente
      const updatedTracked = [...state.trackedProducts];
      for (const item of enrichedScannedItems) {
        const existingIdx = updatedTracked.findIndex(
          (tp) => tp.name.toLowerCase().trim() === item.name.toLowerCase().trim()
        );
        if (existingIdx >= 0) {
          const existing = updatedTracked[existingIdx];
          const newHistory = [
            ...existing.history.filter((h) => h.monthId !== resolvedMonthId),
            {
              monthId: resolvedMonthId,
              monthLabel: currentShortLabel,
              price: item.unitPrice,
            },
          ].sort((a, b) => a.monthId.localeCompare(b.monthId));

          const prices = newHistory.map((h) => h.price);
          const lowestPrice = Math.min(...prices);
          const highestPrice = Math.max(...prices);
          const firstPrice = newHistory[0]?.price || item.unitPrice;
          const latestPrice =
            newHistory[newHistory.length - 1]?.price || item.unitPrice;
          const trend =
            firstPrice > 0
              ? Math.round(((latestPrice - firstPrice) / firstPrice) * 1000) /
                10
              : 0;
          updatedTracked[existingIdx] = {
            ...existing,
            currentPrice: latestPrice,
            lowestPrice,
            highestPrice,
            priceTrendPercent: trend,
            history: newHistory,
          };
        } else {
          updatedTracked.push({
            name: item.name,
            category: 'Nota Fiscal',
            unit: item.unit,
            currentPrice: item.unitPrice,
            lowestPrice: item.unitPrice,
            highestPrice: item.unitPrice,
            priceTrendPercent: 0,
            history: [
              {
                monthId: resolvedMonthId,
                monthLabel: currentShortLabel,
                price: item.unitPrice,
              },
            ],
          });
        }
      }

      const activeMonthsWithTotals = updatedMonths.filter(
        (m) => m.totalAmount > 0 || m.itemsCount > 0
      );
      let nextCompA = state.comparisonMonthAId;
      let nextCompB = state.comparisonMonthBId;
      if (
        nextCompA === nextCompB &&
        activeMonthsWithTotals.length >= 2
      ) {
        nextCompA = activeMonthsWithTotals[0].id;
        nextCompB = activeMonthsWithTotals[1].id;
      }

      const secondMonth = updatedMonths.find((m) => m.id !== activeId);

      return {
        items: updatedItems,
        purchases: allPurchases,
        months: updatedMonths,
        trackedProducts: updatedTracked,
        selectedMonthId: resolvedMonthId,
        targetScanMonthId: resolvedMonthId,
        comparisonMonthAId: nextCompA,
        comparisonMonthBId: nextCompB,
        previousMonth: secondMonth ? secondMonth.label : state.previousMonth,
        previousMonthTotal: secondMonth
          ? secondMonth.totalAmount
          : state.previousMonthTotal,
      };
    });
  },

  clonePreviousMonthList: () => {
    set((state) => ({
      items: state.items.map((item) => ({
        ...item,
        isChecked: false,
      })),
    }));
  },

  cloneSpecificMonthList: (monthId: string) => {
    const foundPurchases = get().purchases.filter((p) => p.monthId === monthId);
    const activeId =
      get().months.find((m) => m.status === 'active')?.id ||
      getCurrentYearMonthId();
    if (foundPurchases.length > 0 && foundPurchases[0].items.length > 0) {
      const clonedItems: ShoppingItemUI[] = foundPurchases[0].items.map((pi) => ({
        id: `cloned-${Date.now()}-${pi.id}`,
        name: pi.name,
        quantity: pi.quantity,
        unit: pi.unit,
        price: pi.unitPrice,
        previousPrice: pi.previousPrice || pi.unitPrice,
        isChecked: false,
        category: pi.category,
      }));

      set({
        items: clonedItems,
        selectedMonthId: activeId,
      });
    } else {
      get().clonePreviousMonthList();
    }
  },

  resetAllData: () => {
    const currentId = getCurrentYearMonthId();
    const currentMeta = getMonthMetadata(currentId);
    const emptyCurrentMonth: MonthRecord = {
      id: currentId,
      label: currentMeta.label,
      shortLabel: currentMeta.shortLabel,
      monthIndex: currentMeta.monthIndex,
      year: currentMeta.year,
      totalAmount: 0,
      status: 'active',
      itemsCount: 0,
      savingsVsPrevious: 0,
      categoriesBreakdown: [],
    };

    set({
      isDemoData: false,
      selectedMonthId: currentId,
      targetScanMonthId: currentId,
      comparisonMonthAId: currentId,
      comparisonMonthBId: currentId,
      items: [],
      previousMonthTotal: 0,
      selectedPurchase: null,
      months: [emptyCurrentMonth],
      purchases: [],
      trackedProducts: [],
    });
  },

  restoreDemoData: () => {
    const activeId = MONTHS_DATA[0]?.id || getCurrentYearMonthId();
    const prevId = MONTHS_DATA[1]?.id || getPreviousYearMonthId(activeId);
    set({
      isDemoData: true,
      selectedMonthId: activeId,
      targetScanMonthId: activeId,
      comparisonMonthAId: activeId,
      comparisonMonthBId: prevId,
      items: INITIAL_ITEMS,
      previousMonthTotal: 312.40,
      selectedPurchase: null,
      months: MONTHS_DATA,
      purchases: PURCHASES_DATA,
      trackedProducts: TRACKED_PRODUCTS_DATA,
    });
  },

  getCurrentTotal: () => {
    return get().items.reduce((acc, item) => acc + item.quantity * item.price, 0);
  },

  getCheckedTotal: () => {
    return get().items
      .filter((i) => i.isChecked)
      .reduce((acc, item) => acc + item.quantity * item.price, 0);
  },

  getCheckedCount: () => {
    const total = get().items.length;
    const checked = get().items.filter((i) => i.isChecked).length;
    return { checked, total };
  },

  getMonthById: (id: string) => {
    return get().months.find((m) => m.id === id);
  },

  getPurchasesByMonth: (monthId: string) => {
    return get().purchases.filter((p) => p.monthId === monthId);
  },

  getMonthlyAverages: () => {
    const months = get().months;
    if (months.length === 0) {
      const curId = getCurrentYearMonthId();
      const meta = getMonthMetadata(curId);
      const fallback: MonthRecord = {
        id: curId,
        label: meta.label,
        shortLabel: meta.shortLabel,
        monthIndex: meta.monthIndex,
        year: meta.year,
        totalAmount: 0,
        status: 'active',
        itemsCount: 0,
        categoriesBreakdown: [],
      };
      return { average: 0, lowestMonth: fallback, highestMonth: fallback };
    }
    const total = months.reduce((acc, m) => acc + m.totalAmount, 0);
    const average = total / months.length;

    const sorted = [...months].sort((a, b) => a.totalAmount - b.totalAmount);
    const lowestMonth = sorted[0];
    const highestMonth = sorted[sorted.length - 1];

    return {
      average: Math.round(average * 100) / 100,
      lowestMonth,
      highestMonth,
    };
  },
}; });
