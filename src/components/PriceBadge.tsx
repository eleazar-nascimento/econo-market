import React from 'react';
import { View, Text } from 'react-native';
import { TrendingDown, TrendingUp, Minus, Sparkles } from 'lucide-react-native';

interface PriceBadgeProps {
  currentPrice: number;
  previousPrice?: number;
  size?: 'sm' | 'md';
}

export function PriceBadge({ currentPrice, previousPrice, size = 'sm' }: PriceBadgeProps) {
  const iconSize = size === 'sm' ? 11 : 13;

  if (!previousPrice || previousPrice <= 0) {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#F5F3FF',
          borderColor: '#DDD6FE',
          borderWidth: 1,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
        }}
      >
        <Sparkles size={iconSize} color="#7C3AED" />
        <Text
          style={{
            color: '#6D28D9',
            fontSize: 11,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginLeft: 4,
          }}
        >
          Novo
        </Text>
      </View>
    );
  }

  const diff = currentPrice - previousPrice;
  const percent = (diff / previousPrice) * 100;
  const rounded = Math.round(percent * 10) / 10;

  // Mais barato (Economia)
  if (rounded <= -2.5) {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#ECFDF5',
          borderColor: '#A7F3D0',
          borderWidth: 1,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
        }}
      >
        <TrendingDown size={iconSize} color="#059669" />
        <Text
          style={{
            color: '#047857',
            fontSize: 11,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginLeft: 4,
          }}
        >
          {rounded}%
        </Text>
      </View>
    );
  }

  // Mais caro (Inflação)
  if (rounded >= 2.5) {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#FEF2F2',
          borderColor: '#FECACA',
          borderWidth: 1,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
        }}
      >
        <TrendingUp size={iconSize} color="#DC2626" />
        <Text
          style={{
            color: '#B91C1C',
            fontSize: 11,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginLeft: 4,
          }}
        >
          +{rounded}%
        </Text>
      </View>
    );
  }

  // Preço Estável
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderColor: '#E2E8F0',
        borderWidth: 1,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
      }}
    >
      <Minus size={iconSize} color="#64748B" />
      <Text
        style={{
          color: '#475569',
          fontSize: 11,
          fontFamily: 'SpaceGrotesk_500Medium',
          marginLeft: 4,
        }}
      >
        Estável
      </Text>
    </View>
  );
}
