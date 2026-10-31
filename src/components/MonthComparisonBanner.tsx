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
    <View className="bg-grayscale-700 border border-grayscale-600 rounded-2xl p-4 shadow-lg mb-4">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center">
          <View className="w-8 h-8 rounded-full bg-primary/20 items-center justify-center mr-2">
            <DollarSign size={18} color="#10B981" />
          </View>
          <Text className="text-grayscale-100 font-semibold text-headline">
            Comparativo Mensal
          </Text>
        </View>

        {hasComparison && (
          <View
            className={`flex-row items-center px-2.5 py-1 rounded-pill ${
              isCheaper
                ? 'bg-savings-green/20 border border-savings-green/40'
                : 'bg-inflation-red/20 border border-inflation-red/40'
            }`}
          >
            {isCheaper ? (
              <TrendingDown size={14} color="#10B981" />
            ) : (
              <TrendingUp size={14} color="#EF4444" />
            )}
            <Text
              className={`text-caption font-bold ml-1 ${
                isCheaper ? 'text-savings-green' : 'text-inflation-red'
              }`}
            >
              {Math.abs(Math.round(percentChange * 10) / 10)}%{' '}
              {isCheaper ? 'mais econômico' : 'mais caro'}
            </Text>
          </View>
        )}
      </View>

      <View className="flex-row items-center justify-between pt-2 border-t border-grayscale-600/50">
        <View>
          <Text className="text-grayscale-400 text-caption font-medium uppercase tracking-wider">
            {currentMonthName}
          </Text>
          <Text className="text-grayscale-100 text-title-3 font-bold mt-0.5">
            {formatCurrencyBRL(currentTotal)}
          </Text>
        </View>

        <View className="h-9 w-px bg-grayscale-600 mx-2" />

        <View>
          <Text className="text-grayscale-400 text-caption font-medium uppercase tracking-wider">
            {previousMonthName}
          </Text>
          <Text className="text-grayscale-300 text-title-3 font-semibold mt-0.5">
            {formatCurrencyBRL(previousTotal)}
          </Text>
        </View>

        <View className="h-9 w-px bg-grayscale-600 mx-2" />

        <View className="items-end">
          <Text className="text-grayscale-400 text-caption font-medium uppercase tracking-wider">
            Diferença
          </Text>
          <Text
            className={`text-title-3 font-bold mt-0.5 ${
              isCheaper ? 'text-savings-green' : 'text-inflation-red'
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

