import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { TrendingDown, TrendingUp, DollarSign } from 'lucide-react-native';
import {
  AnimatedCurrency,
  MOTION_SPRING,
} from './motion/MotionPrimitives';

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
  const badgeScale = useSharedValue(1);

  useEffect(() => {
    badgeScale.value = withSequence(
      withTiming(0.9, { duration: 90 }),
      withSpring(1, MOTION_SPRING)
    );
  }, [percentChange, isCheaper, badgeScale]);

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  return (
    <View
      style={{
        backgroundColor: '#FFFFFF',
        borderColor: '#E2E8F0',
        borderWidth: 1,
        borderRadius: 18,
        padding: 14,
        marginBottom: 14,
      }}
    >
      {/* Topo do Card: Título + Pílula de Variação com quebra responsiva */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 10,
              backgroundColor: '#ECFDF5',
              borderColor: '#D1FAE5',
              borderWidth: 1,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 8,
            }}
          >
            <DollarSign size={16} color="#059669" />
          </View>
          <Text
            numberOfLines={1}
            style={{
              color: '#0F172A',
              fontSize: 15,
              fontFamily: 'SpaceGrotesk_700Bold',
              flexShrink: 1,
            }}
          >
            Comparativo Mensal
          </Text>
        </View>

        {hasComparison ? (
          <Animated.View
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 999,
                borderWidth: 1,
                backgroundColor: isCheaper ? '#ECFDF5' : '#FEF2F2',
                borderColor: isCheaper ? '#A7F3D0' : '#FECACA',
              },
              badgeAnimatedStyle,
            ]}
          >
            {isCheaper ? (
              <TrendingDown size={13} color="#059669" />
            ) : (
              <TrendingUp size={13} color="#DC2626" />
            )}
            <Text
              numberOfLines={1}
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
          </Animated.View>
        ) : (
          <View
            style={{
              paddingHorizontal: 9,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: '#F1F5F9',
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_600SemiBold',
                color: '#64748B',
              }}
            >
              Sem mês anterior
            </Text>
          </View>
        )}
      </View>

      {/* Grade de 3 Colunas 100% Responsiva (nunca encavala em 320px+) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: '#F1F5F9',
        }}
      >
        <View style={{ flex: 1, paddingRight: 4 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#64748B',
              fontSize: 10,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              textTransform: 'uppercase',
            }}
          >
            {currentMonthName}
          </Text>
          <AnimatedCurrency
            value={currentTotal}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{
              color: '#0F172A',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginTop: 2,
            }}
          />
        </View>

        <View
          style={{
            height: 28,
            width: 1,
            backgroundColor: '#E2E8F0',
            marginHorizontal: 6,
          }}
        />

        <View style={{ flex: 1, paddingHorizontal: 4 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#64748B',
              fontSize: 10,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              textTransform: 'uppercase',
            }}
          >
            {previousMonthName}
          </Text>
          <AnimatedCurrency
            value={previousTotal}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{
              color: '#475569',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              marginTop: 2,
            }}
          />
        </View>

        <View
          style={{
            height: 28,
            width: 1,
            backgroundColor: '#E2E8F0',
            marginHorizontal: 6,
          }}
        />

        <View style={{ flex: 1, alignItems: 'flex-end', paddingLeft: 4 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#64748B',
              fontSize: 10,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              textTransform: 'uppercase',
            }}
          >
            Diferença
          </Text>
          <AnimatedCurrency
            value={hasComparison ? diff : 0}
            prefix={hasComparison && diff > 0 ? '+' : ''}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginTop: 2,
              color: !hasComparison
                ? '#64748B'
                : isCheaper
                ? '#059669'
                : '#DC2626',
            }}
          />
        </View>
      </View>
    </View>
  );
}
