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
      <View className="flex-row items-center bg-accent-purple/15 border border-accent-purple/30 px-2 py-0.5 rounded-full">
        <Sparkles size={size === 'sm' ? 10 : 12} color="#A78BFA" />
        <Text className="text-purple-300 text-caption font-medium ml-1">Novo</Text>
      </View>
    );
  }

  const diff = currentPrice - previousPrice;
  const percent = (diff / previousPrice) * 100;
  const rounded = Math.round(percent * 10) / 10;

  // Mais barato (Economia)
  if (rounded <= -2.5) {
    return (
      <View className="flex-row items-center bg-savings-green/15 border border-savings-green/30 px-2 py-0.5 rounded-full">
        <TrendingDown size={size === 'sm' ? 11 : 13} color="#10B981" />
        <Text className="text-savings-green text-caption font-semibold ml-1">
          {rounded}%
        </Text>
      </View>
    );
  }

  // Mais caro (Subiu de preço)
  if (rounded >= 2.5) {
    return (
      <View className="flex-row items-center bg-inflation-red/15 border border-inflation-red/30 px-2 py-0.5 rounded-full">
        <TrendingUp size={size === 'sm' ? 11 : 13} color="#EF4444" />
        <Text className="text-inflation-red text-caption font-semibold ml-1">
          +{rounded}%
        </Text>
      </View>
    );
  }

  // Preço estável
  return (
    <View className="flex-row items-center bg-grayscale-600/40 border border-grayscale-600 px-2 py-0.5 rounded-full">
      <Minus size={size === 'sm' ? 10 : 12} color="#94A3B8" />
      <Text className="text-grayscale-400 text-caption font-medium ml-1">Estável</Text>
    </View>
  );
}

