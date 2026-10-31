import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  TrendingDown,
  TrendingUp,
  Minus,
  Sparkles,
  ArrowRight,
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

  // Classifica os itens mês a mês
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

  // Economia e custo extra em R$
  const totalSaved = cheaperItems.reduce(
    (acc, i) => acc + Math.abs(i.diff) * i.quantity,
    0
  );
  const totalExtraCost = expensiveItems.reduce(
    (acc, i) => acc + i.diff * i.quantity,
    0
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top', 'left', 'right']}>
      {/* Cabeçalho */}
      <View className="px-5 pt-3 pb-3.5 border-b border-slate-200 bg-white">
        <Text className="text-emerald-700 text-caption font-bold uppercase tracking-wider">
          Inteligência de Preços
        </Text>
        <Text className="text-slate-900 text-title-2 font-bold">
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

        {/* Cards Rápidos de Economia & Inflação */}
        <View className="flex-row gap-3 mb-5">
          <View className="flex-1 bg-white border border-emerald-200 rounded-2xl p-3.5 shadow-xs">
            <View className="flex-row items-center mb-1">
              <TrendingDown size={16} color="#059669" />
              <Text className="text-emerald-700 text-caption font-bold ml-1.5">
                Economia Achada
              </Text>
            </View>
            <Text className="text-slate-900 text-title-3 font-bold">
              {formatCurrencyBRL(totalSaved)}
            </Text>
            <Text className="text-slate-500 text-caption mt-0.5">
              {cheaperItems.length} itens mais baratos
            </Text>
          </View>

          <View className="flex-1 bg-white border border-rose-200 rounded-2xl p-3.5 shadow-xs">
            <View className="flex-row items-center mb-1">
              <TrendingUp size={16} color="#DC2626" />
              <Text className="text-rose-700 text-caption font-bold ml-1.5">
                Subiram de Preço
              </Text>
            </View>
            <Text className="text-slate-900 text-title-3 font-bold">
              {formatCurrencyBRL(totalExtraCost)}
            </Text>
            <Text className="text-slate-500 text-caption mt-0.5">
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
                ? 'bg-brand-600 border-brand-600'
                : 'bg-white border-slate-200'
            }`}
          >
            <Text
              className={`text-caption font-bold ${
                activeFilter === 'all' ? 'text-white' : 'text-slate-700'
              }`}
            >
              Todos ({analyzedItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('cheaper')}
            className={`flex-row items-center px-3.5 py-1.5 rounded-full border ${
              activeFilter === 'cheaper'
                ? 'bg-emerald-600 border-emerald-600'
                : 'bg-emerald-50 border-emerald-200'
            }`}
          >
            <TrendingDown
              size={14}
              color={activeFilter === 'cheaper' ? '#FFFFFF' : '#059669'}
            />
            <Text
              className={`text-caption font-bold ml-1.5 ${
                activeFilter === 'cheaper' ? 'text-white' : 'text-emerald-700'
              }`}
            >
              Mais Baratos ({cheaperItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('expensive')}
            className={`flex-row items-center px-3.5 py-1.5 rounded-full border ${
              activeFilter === 'expensive'
                ? 'bg-rose-600 border-rose-600'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            <TrendingUp
              size={14}
              color={activeFilter === 'expensive' ? '#FFFFFF' : '#DC2626'}
            />
            <Text
              className={`text-caption font-bold ml-1.5 ${
                activeFilter === 'expensive' ? 'text-white' : 'text-rose-700'
              }`}
            >
              Subiram ({expensiveItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('stable')}
            className={`flex-row items-center px-3.5 py-1.5 rounded-full border ${
              activeFilter === 'stable'
                ? 'bg-slate-700 border-slate-700'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <Minus
              size={14}
              color={activeFilter === 'stable' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              className={`text-caption font-bold ml-1.5 ${
                activeFilter === 'stable' ? 'text-white' : 'text-slate-700'
              }`}
            >
              Estáveis ({stableItems.length})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Lista Detalhada Lado a Lado */}
        <View className="gap-2.5">
          {filteredItems.map((item) => (
            <View
              key={item.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs"
            >
              <View className="flex-row items-start justify-between mb-2.5">
                <View className="flex-1 mr-2">
                  <Text className="text-slate-900 text-body font-bold">
                    {item.name}
                  </Text>
                  <Text className="text-slate-500 text-caption font-medium">
                    Qtd comprada: {item.quantity} {item.unit}
                  </Text>
                </View>

                {item.status === 'cheaper' && (
                  <View className="bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex-row items-center">
                    <TrendingDown size={12} color="#059669" />
                    <Text className="text-emerald-700 text-caption font-bold ml-1">
                      {item.percent}%
                    </Text>
                  </View>
                )}

                {item.status === 'expensive' && (
                  <View className="bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full flex-row items-center">
                    <TrendingUp size={12} color="#DC2626" />
                    <Text className="text-rose-700 text-caption font-bold ml-1">
                      +{item.percent}%
                    </Text>
                  </View>
                )}

                {item.status === 'stable' && (
                  <View className="bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full flex-row items-center">
                    <Minus size={12} color="#64748B" />
                    <Text className="text-slate-600 text-caption font-medium ml-1">
                      Estável
                    </Text>
                  </View>
                )}

                {item.status === 'new' && (
                  <View className="bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-full flex-row items-center">
                    <Sparkles size={12} color="#7C3AED" />
                    <Text className="text-purple-700 text-caption font-semibold ml-1">
                      Novo
                    </Text>
                  </View>
                )}
              </View>

              {/* Lado a Lado: Mês Passado vs Este Mês */}
              <View className="flex-row items-center justify-between bg-slate-50 border border-slate-100 rounded-xl p-3">
                <View>
                  <Text className="text-slate-500 text-caption font-medium">Mês Anterior</Text>
                  <Text className="text-slate-700 text-callout font-semibold">
                    {item.previousPrice
                      ? formatCurrencyBRL(item.previousPrice)
                      : '—'}
                  </Text>
                </View>

                <ArrowRight size={16} color="#94A3B8" />

                <View>
                  <Text className="text-slate-500 text-caption font-medium">Preço Atual</Text>
                  <Text className="text-slate-900 text-callout font-bold">
                    {formatCurrencyBRL(item.price)}
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="text-slate-500 text-caption font-medium">Diferença</Text>
                  <Text
                    className={`text-callout font-bold ${
                      item.diff < 0
                        ? 'text-emerald-600'
                        : item.diff > 0
                        ? 'text-rose-600'
                        : 'text-slate-600'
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
