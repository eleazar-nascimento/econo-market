import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  TrendingDown,
  TrendingUp,
  Minus,
  Sparkles,
  ArrowRight,
  Filter,
} from 'lucide-react-native';
import { useShoppingStore } from '../../src/store/shoppingStore';
import { MonthComparisonBanner } from '../../src/components/MonthComparisonBanner';
import { formatCurrencyBRL } from '../../src/services/pricingService';

type FilterType = 'all' | 'cheaper' | 'expensive' | 'stable';

export default function ComparisonScreen() {
  const {
    items,
    activeMonth,
    previousMonth,
    previousMonthTotal,
    getCurrentTotal,
  } = useShoppingStore();

  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const currentTotal = getCurrentTotal();

  // Processa e classifica os itens
  const analyzedItems = items.map((item) => {
    const prev = item.previousPrice;
    if (!prev || prev <= 0) {
      return {
        ...item,
        status: 'new' as const,
        diff: 0,
        percent: 0,
      };
    }
    const diff = item.price - prev;
    const percent = (diff / prev) * 100;
    const roundedPercent = Math.round(percent * 10) / 10;

    let status: 'cheaper' | 'expensive' | 'stable' = 'stable';
    if (roundedPercent <= -2.5) status = 'cheaper';
    else if (roundedPercent >= 2.5) status = 'expensive';

    return {
      ...item,
      status,
      diff,
      percent: roundedPercent,
    };
  });

  const cheaperItems = analyzedItems.filter((i) => i.status === 'cheaper');
  const expensiveItems = analyzedItems.filter((i) => i.status === 'expensive');
  const stableItems = analyzedItems.filter((i) => i.status === 'stable');

  const filteredItems = analyzedItems.filter((i) => {
    if (activeFilter === 'cheaper') return i.status === 'cheaper';
    if (activeFilter === 'expensive') return i.status === 'expensive';
    if (activeFilter === 'stable') return i.status === 'stable';
    return true;
  });

  // Cálculo da economia líquida nos itens comparáveis
  const totalSaved = cheaperItems.reduce(
    (acc, i) => acc + Math.abs(i.diff) * i.quantity,
    0
  );
  const totalExtraCost = expensiveItems.reduce(
    (acc, i) => acc + i.diff * i.quantity,
    0
  );

  return (
    <SafeAreaView className="flex-1 bg-grayscale-800" edges={['top', 'left', 'right']}>
      {/* Cabeçalho */}
      <View className="px-5 pt-3 pb-3 border-b border-grayscale-700">
        <Text className="text-grayscale-400 text-caption font-medium uppercase tracking-wider">
          Inteligência de Preços
        </Text>
        <Text className="text-grayscale-100 text-title-2 font-bold">
          Comparativo Mês a Mês
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-4"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Banner Geral do Carrinho */}
        <MonthComparisonBanner
          currentTotal={currentTotal}
          previousTotal={previousMonthTotal}
          currentMonthName={activeMonth}
          previousMonthName={previousMonth}
        />

        {/* Cards Rápidos de Impacto Financeiro */}
        <View className="flex-row gap-3 mb-5">
          <View className="flex-1 bg-grayscale-700 border border-savings-green/30 rounded-xl p-3">
            <View className="flex-row items-center mb-1">
              <TrendingDown size={16} color="#10B981" />
              <Text className="text-savings-green text-caption font-bold ml-1.5">
                Economia Achada
              </Text>
            </View>
            <Text className="text-grayscale-100 text-title-3 font-bold">
              {formatCurrencyBRL(totalSaved)}
            </Text>
            <Text className="text-grayscale-400 text-caption mt-0.5">
              {cheaperItems.length} itens mais baratos
            </Text>
          </View>

          <View className="flex-1 bg-grayscale-700 border border-inflation-red/30 rounded-xl p-3">
            <View className="flex-row items-center mb-1">
              <TrendingUp size={16} color="#EF4444" />
              <Text className="text-inflation-red text-caption font-bold ml-1.5">
                Subiram de Preço
              </Text>
            </View>
            <Text className="text-grayscale-100 text-title-3 font-bold">
              {formatCurrencyBRL(totalExtraCost)}
            </Text>
            <Text className="text-grayscale-400 text-caption mt-0.5">
              {expensiveItems.length} itens inflacionados
            </Text>
          </View>
        </View>

        {/* Filtros em Pílula */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-4"
          contentContainerStyle={{ gap: 8 }}
        >
          <TouchableOpacity
            onPress={() => setActiveFilter('all')}
            className={`px-3.5 py-1.5 rounded-full border ${
              activeFilter === 'all'
                ? 'bg-primary border-primary'
                : 'bg-grayscale-700 border-grayscale-600'
            }`}
          >
            <Text
              className={`text-caption font-semibold ${
                activeFilter === 'all' ? 'text-grayscale-900' : 'text-grayscale-300'
              }`}
            >
              Todos ({analyzedItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('cheaper')}
            className={`flex-row items-center px-3.5 py-1.5 rounded-full border ${
              activeFilter === 'cheaper'
                ? 'bg-savings-green border-savings-green'
                : 'bg-grayscale-700 border-grayscale-600'
            }`}
          >
            <TrendingDown
              size={14}
              color={activeFilter === 'cheaper' ? '#080A0F' : '#10B981'}
            />
            <Text
              className={`text-caption font-semibold ml-1.5 ${
                activeFilter === 'cheaper'
                  ? 'text-grayscale-900'
                  : 'text-savings-green'
              }`}
            >
              Mais Baratos ({cheaperItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('expensive')}
            className={`flex-row items-center px-3.5 py-1.5 rounded-full border ${
              activeFilter === 'expensive'
                ? 'bg-inflation-red border-inflation-red'
                : 'bg-grayscale-700 border-grayscale-600'
            }`}
          >
            <TrendingUp
              size={14}
              color={activeFilter === 'expensive' ? '#080A0F' : '#EF4444'}
            />
            <Text
              className={`text-caption font-semibold ml-1.5 ${
                activeFilter === 'expensive'
                  ? 'text-grayscale-900'
                  : 'text-inflation-red'
              }`}
            >
              Subiram ({expensiveItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('stable')}
            className={`flex-row items-center px-3.5 py-1.5 rounded-full border ${
              activeFilter === 'stable'
                ? 'bg-grayscale-500 border-grayscale-400'
                : 'bg-grayscale-700 border-grayscale-600'
            }`}
          >
            <Minus
              size={14}
              color={activeFilter === 'stable' ? '#080A0F' : '#94A3B8'}
            />
            <Text
              className={`text-caption font-semibold ml-1.5 ${
                activeFilter === 'stable'
                  ? 'text-grayscale-900'
                  : 'text-grayscale-400'
              }`}
            >
              Estáveis ({stableItems.length})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Lista Detalhada com Comparação Lado a Lado */}
        <View className="gap-2.5">
          {filteredItems.map((item) => (
            <View
              key={item.id}
              className="bg-grayscale-700 border border-grayscale-600 rounded-xl p-3.5"
            >
              <View className="flex-row items-start justify-between mb-2">
                <View className="flex-1 mr-2">
                  <Text className="text-grayscale-100 text-body font-semibold">
                    {item.name}
                  </Text>
                  <Text className="text-grayscale-400 text-caption">
                    Qtd comprada: {item.quantity} {item.unit}
                  </Text>
                </View>

                {item.status === 'cheaper' && (
                  <View className="bg-savings-green/20 border border-savings-green/40 px-2 py-0.5 rounded-full flex-row items-center">
                    <TrendingDown size={12} color="#10B981" />
                    <Text className="text-savings-green text-caption font-bold ml-1">
                      {item.percent}%
                    </Text>
                  </View>
                )}

                {item.status === 'expensive' && (
                  <View className="bg-inflation-red/20 border border-inflation-red/40 px-2 py-0.5 rounded-full flex-row items-center">
                    <TrendingUp size={12} color="#EF4444" />
                    <Text className="text-inflation-red text-caption font-bold ml-1">
                      +{item.percent}%
                    </Text>
                  </View>
                )}

                {item.status === 'stable' && (
                  <View className="bg-grayscale-600/40 border border-grayscale-600 px-2 py-0.5 rounded-full flex-row items-center">
                    <Minus size={12} color="#94A3B8" />
                    <Text className="text-grayscale-400 text-caption font-medium ml-1">
                      Estável
                    </Text>
                  </View>
                )}

                {item.status === 'new' && (
                  <View className="bg-purple-900/30 border border-purple-500/40 px-2 py-0.5 rounded-full flex-row items-center">
                    <Sparkles size={12} color="#C084FC" />
                    <Text className="text-purple-300 text-caption font-medium ml-1">
                      Novo
                    </Text>
                  </View>
                )}
              </View>

              {/* Comparativo de Preço: Mês Passado vs Este Mês */}
              <View className="flex-row items-center justify-between bg-grayscale-800/80 rounded-lg p-2.5">
                <View>
                  <Text className="text-grayscale-500 text-caption">Mês Anterior</Text>
                  <Text className="text-grayscale-300 text-callout font-medium">
                    {item.previousPrice
                      ? formatCurrencyBRL(item.previousPrice)
                      : '—'}
                  </Text>
                </View>

                <ArrowRight size={16} color="#64748B" />

                <View>
                  <Text className="text-grayscale-500 text-caption">Preço Atual</Text>
                  <Text className="text-grayscale-100 text-callout font-bold">
                    {formatCurrencyBRL(item.price)}
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="text-grayscale-500 text-caption">Impacto Total</Text>
                  <Text
                    className={`text-callout font-bold ${
                      item.diff < 0
                        ? 'text-savings-green'
                        : item.diff > 0
                        ? 'text-inflation-red'
                        : 'text-grayscale-300'
                    }`}
                  >
                    {item.diff === 0
                      ? 'R$ 0,00'
                      : `${item.diff > 0 ? '+' : ''}${formatCurrencyBRL(
                          item.diff * item.quantity
                        )}`}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

