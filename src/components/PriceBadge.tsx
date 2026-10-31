import React from 'react';
import { View, Text } from 'react-native';
import { TrendingDown, TrendingUp, Minus, Sparkles } from 'lucide-react-native';

interface PriceBadgeProps {
  currentPrice: number;
  previousPrice?: number;
  size?: 'sm' | 'md';
}

export function PriceBadge({ currentPrice, previousPrice, size = 'sm' }: PriceBadgeProps) {
  if (!previousPrice || previousPrice <= 0) {
    return (
      <View className="flex-row items-center bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-full">
        <Sparkles size={size === 'sm' ? 10 : 12} color="#7C3AED" />
        <Text className="text-purple-700 text-caption font-semibold ml-1">Novo</Text>
      </View>
    );
  }

  const diff = currentPrice - previousPrice;
  const percent = (diff / previousPrice) * 100;
  const rounded = Math.round(percent * 10) / 10;

  // Mais barato (Economia no Supermercado)
  if (rounded <= -2.5) {
    return (
      <View className="flex-row items-center bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
        <TrendingDown size={size === 'sm' ? 12 : 14} color="#059669" />
        <Text className="text-emerald-700 text-caption font-bold ml-1">
          {rounded}%
        </Text>
      </View>
    );
  }

  // Mais caro (Alerta de Inflação do Item)
  if (rounded >= 2.5) {
    return (
      <View className="flex-row items-center bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
        <TrendingUp size={size === 'sm' ? 12 : 14} color="#DC2626" />
        <Text className="text-rose-700 text-caption font-bold ml-1">
          +{rounded}%
        </Text>
      </View>
    );
  }

  // Preço Estável
  return (
    <View className="flex-row items-center bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
      <Minus size={size === 'sm' ? 10 : 12} color="#64748B" />
      <Text className="text-slate-600 text-caption font-medium ml-1">Estável</Text>
    </View>
  );
}
