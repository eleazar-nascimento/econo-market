import React from 'react';
import { View, Text } from 'react-native';
import { TrendingDown, TrendingUp, DollarSign } from 'lucide-react-native';
import { formatCurrencyBRL } from '../services/pricingService';

interface MonthComparisonBannerProps {
  currentTotal: number;
  previousTotal: number;
  currentMonthName?: string;
  previousMonthName?: string;
}

export function MonthComparisonBanner({
  currentTotal,
  previousTotal,
  currentMonthName = 'Este Mês',
  previousMonthName = 'Mês Anterior',
}: MonthComparisonBannerProps) {
  const diff = currentTotal - previousTotal;
  const percentChange = previousTotal > 0 ? (diff / previousTotal) * 100 : 0;
  const isCheaper = diff < 0;
  const hasComparison = previousTotal > 0;

  return (
    <View className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm mb-4">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center">
          <View className="w-8 h-8 rounded-full bg-emerald-50 items-center justify-center mr-2 border border-emerald-100">
            <DollarSign size={18} color="#059669" />
          </View>
          <Text className="text-slate-900 font-bold text-headline">
            Comparativo Mensal
          </Text>
        </View>

        {hasComparison && (
          <View
            className={`flex-row items-center px-2.5 py-1 rounded-full border ${
              isCheaper
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            {isCheaper ? (
              <TrendingDown size={14} color="#059669" />
            ) : (
              <TrendingUp size={14} color="#DC2626" />
            )}
            <Text
              className={`text-caption font-bold ml-1 ${
                isCheaper ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {Math.abs(Math.round(percentChange * 10) / 10)}%{' '}
              {isCheaper ? 'mais econômico' : 'mais caro'}
            </Text>
          </View>
        )}
      </View>

      <View className="flex-row items-center justify-between pt-3 border-t border-slate-100">
        <View>
          <Text className="text-slate-500 text-caption font-semibold uppercase tracking-wider">
            {currentMonthName}
          </Text>
          <Text className="text-slate-900 text-title-3 font-bold mt-0.5">
            {formatCurrencyBRL(currentTotal)}
          </Text>
        </View>

        <View className="h-8 w-px bg-slate-200 mx-2" />

        <View>
          <Text className="text-slate-500 text-caption font-semibold uppercase tracking-wider">
            {previousMonthName}
          </Text>
          <Text className="text-slate-600 text-title-3 font-semibold mt-0.5">
            {formatCurrencyBRL(previousTotal)}
          </Text>
        </View>

        <View className="h-8 w-px bg-slate-200 mx-2" />

        <View className="items-end">
          <Text className="text-slate-500 text-caption font-semibold uppercase tracking-wider">
            Diferença
          </Text>
          <Text
            className={`text-title-3 font-bold mt-0.5 ${
              isCheaper ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {diff > 0 ? '+' : ''}
            {formatCurrencyBRL(diff)}
          </Text>
        </View>
      </View>
    </View>
  );
}
