export interface PriceComparisonResult {
  currentTotal: number;
  previousTotal: number;
  difference: number;
  percentChange: number;
  isCheaper: boolean;
  isMoreExpensive: boolean;
  cheaperItemsCount: number;
  moreExpensiveItemsCount: number;
  stableItemsCount: number;
}

export function compareTotals(currentTotal: number, previousTotal: number): {
  difference: number;
  percentChange: number;
  isCheaper: boolean;
  isMoreExpensive: boolean;
} {
  const difference = currentTotal - previousTotal;
  const percentChange = previousTotal > 0 ? (difference / previousTotal) * 100 : 0;

  return {
    difference,
    percentChange: Math.round(percentChange * 10) / 10,
    isCheaper: difference < 0,
    isMoreExpensive: difference > 0,
  };
}

export function calculateItemVariation(
  currentPrice: number,
  previousPrice?: number
): {
  variationPercent: number;
  status: 'cheaper' | 'expensive' | 'stable' | 'new';
  badgeText: string;
} {
  if (!previousPrice || previousPrice <= 0) {
    return {
      variationPercent: 0,
      status: 'new',
      badgeText: 'Item Novo',
    };
  }

  const diff = currentPrice - previousPrice;
  const percent = (diff / previousPrice) * 100;
  const rounded = Math.round(percent * 10) / 10;

  if (rounded <= -3) {
    return {
      variationPercent: rounded,
      status: 'cheaper',
      badgeText: `${rounded}%`,
    };
  }

  if (rounded >= 3) {
    return {
      variationPercent: rounded,
      status: 'expensive',
      badgeText: `+${rounded}%`,
    };
  }

  return {
    variationPercent: rounded,
    status: 'stable',
    badgeText: 'Preço Estável',
  };
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

