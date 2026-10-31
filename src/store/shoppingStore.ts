import { create } from 'zustand';
import { ShoppingItemUI } from '../components/ShoppingListItemCard';
import { ScannedInvoiceResult } from '../services/nfceParser';

interface ShoppingState {
  items: ShoppingItemUI[];
  activeMonth: string;
  previousMonth: string;
  previousMonthTotal: number;
  toggleCheck: (id: string) => void;
  addItem: (item: Omit<ShoppingItemUI, 'id' | 'isChecked'>) => void;
  removeItem: (id: string) => void;
  clearChecked: () => void;
  importScannedInvoice: (result: ScannedInvoiceResult) => void;
  clonePreviousMonthList: () => void;
  getCurrentTotal: () => number;
  getCheckedTotal: () => number;
  getCheckedCount: () => { checked: number; total: number };
}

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

export const useShoppingStore = create<ShoppingState>((set, get) => ({
  items: INITIAL_ITEMS,
  activeMonth: 'Novembro / 2026',
  previousMonth: 'Outubro / 2026',
  previousMonthTotal: 312.40,

  toggleCheck: (id: string) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, isChecked: !item.isChecked } : item
      ),
    }));
  },

  addItem: (newItem) => {
    const id = Date.now().toString();
    set((state) => ({
      items: [
        {
          ...newItem,
          id,
          isChecked: false,
        },
        ...state.items,
      ],
    }));
  },

  removeItem: (id: string) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }));
  },

  clearChecked: () => {
    set((state) => ({
      items: state.items.filter((item) => !item.isChecked),
    }));
  },

  importScannedInvoice: (result: ScannedInvoiceResult) => {
    const convertedItems: ShoppingItemUI[] = result.items.map((scanned) => ({
      id: scanned.id || Date.now().toString() + Math.random(),
      name: scanned.name,
      quantity: scanned.quantity,
      unit: scanned.unit,
      price: scanned.unitPrice,
      previousPrice: scanned.previousPrice,
      isChecked: true, // Já vem conferido da nota
      category: 'Nota Fiscal',
    }));

    set((state) => ({
      items: [...convertedItems, ...state.items],
    }));
  },

  clonePreviousMonthList: () => {
    set((state) => ({
      items: state.items.map((item) => ({
        ...item,
        isChecked: false,
      })),
    }));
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
}));

