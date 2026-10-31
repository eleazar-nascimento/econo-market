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
    <View
      style={{
        backgroundColor: '#FFFFFF',
        borderColor: '#E2E8F0',
        borderWidth: 1,
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: '#ECFDF5',
              borderColor: '#D1FAE5',
              borderWidth: 1,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 8,
            }}
          >
            <DollarSign size={18} color="#059669" />
          </View>
          <Text
            style={{
              color: '#0F172A',
              fontSize: 17,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}
          >
            Comparativo Mensal
          </Text>
        </View>

        {hasComparison && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor: isCheaper ? '#ECFDF5' : '#FEF2F2',
              borderColor: isCheaper ? '#A7F3D0' : '#FECACA',
            }}
          >
            {isCheaper ? (
              <TrendingDown size={14} color="#059669" />
            ) : (
              <TrendingUp size={14} color="#DC2626" />
            )}
            <Text
              style={{
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 4,
                color: isCheaper ? '#047857' : '#B91C1C',
              }}
            >
              {Math.abs(Math.round(percentChange * 10) / 10)}%{' '}
              {isCheaper ? 'mais econômico' : 'mais caro'}
            </Text>
          </View>
        )}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: '#F1F5F9',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#64748B',
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              textTransform: 'uppercase',
            }}
          >
            {currentMonthName}
          </Text>
          <Text
            style={{
              color: '#0F172A',
              fontSize: 18,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginTop: 2,
            }}
          >
            {formatCurrencyBRL(currentTotal)}
          </Text>
        </View>

        <View
          style={{
            height: 32,
            width: 1,
            backgroundColor: '#E2E8F0',
            marginHorizontal: 8,
          }}
        />

        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#64748B',
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              textTransform: 'uppercase',
            }}
          >
            {previousMonthName}
          </Text>
          <Text
            style={{
              color: '#475569',
              fontSize: 18,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              marginTop: 2,
            }}
          >
            {formatCurrencyBRL(previousTotal)}
          </Text>
        </View>

        <View
          style={{
            height: 32,
            width: 1,
            backgroundColor: '#E2E8F0',
            marginHorizontal: 8,
          }}
        />

        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text
            style={{
              color: '#64748B',
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              textTransform: 'uppercase',
            }}
          >
            Diferença
          </Text>
          <Text
            style={{
              fontSize: 18,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginTop: 2,
              color: isCheaper ? '#059669' : '#DC2626',
            }}
          >
            {diff > 0 ? '+' : ''}
            {formatCurrencyBRL(diff)}
          </Text>
        </View>
      </View>
    </View>
  );
}
