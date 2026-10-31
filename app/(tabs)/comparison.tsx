import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  TrendingDown,
  TrendingUp,
  Minus,
  Sparkles,
  ArrowRight,
  Calendar,
} from 'lucide-react-native';
import { useShoppingStore } from '../../src/store/shoppingStore';
import { MonthComparisonBanner } from '../../src/components/MonthComparisonBanner';
import { formatCurrencyBRL } from '../../src/services/pricingService';
import { triggerSelectionHaptic } from '../../src/utils/haptics';

type FilterType = 'all' | 'cheaper' | 'expensive' | 'stable';

export default function ComparisonScreen() {
  const {
    items,
    months,
    comparisonMonthAId,
    comparisonMonthBId,
    setComparisonMonths,
    trackedProducts,
    getCurrentTotal,
  } = useShoppingStore();

  const [activeFilter, setActiveFilter] = useState<FilterType>('all');

  const monthA = months.find((m) => m.id === comparisonMonthAId) || months[0];
  const monthB = months.find((m) => m.id === comparisonMonthBId) || months[1];

  const totalA =
    comparisonMonthAId === '2026-11' ? getCurrentTotal() : monthA.totalAmount;
  const totalB = monthB.totalAmount;

  const analyzedItems = items.map((item) => {
    const tracked = trackedProducts.find(
      (tp) => tp.name.toLowerCase() === item.name.toLowerCase()
    );

    let priceInB = item.previousPrice;
    if (tracked) {
      const histInB = tracked.history.find(
        (h) => h.monthId === comparisonMonthBId
      );
      if (histInB) {
        priceInB = histInB.price;
      }
    }

    if (!priceInB || priceInB <= 0) {
      return {
        ...item,
        priceInB: undefined,
        status: 'new' as const,
        diff: 0,
        percent: 0,
      };
    }

    const diff = item.price - priceInB;
    const percent = (diff / priceInB) * 100;
    const roundedPercent = Math.round(percent * 10) / 10;

    let status: 'cheaper' | 'expensive' | 'stable' = 'stable';
    if (roundedPercent <= -2.5) status = 'cheaper';
    else if (roundedPercent >= 2.5) status = 'expensive';

    return {
      ...item,
      priceInB,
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

  const totalSaved = cheaperItems.reduce(
    (acc, i) => acc + Math.abs(i.diff) * i.quantity,
    0
  );
  const totalExtraCost = expensiveItems.reduce(
    (acc, i) => acc + i.diff * i.quantity,
    0
  );

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      edges={['top', 'left', 'right']}
    >
      {/* Cabeçalho */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 14,
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
        }}
      >
        <Text
          style={{
            color: '#047857',
            fontSize: 12,
            fontFamily: 'SpaceGrotesk_700Bold',
            textTransform: 'uppercase',
            letterSpacing: 0.8,
          }}
        >
          Inteligência de Preços
        </Text>
        <Text
          style={{
            color: '#0F172A',
            fontSize: 22,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}
        >
          Comparativo de Meses
        </Text>
      </View>

      {/* Seletor Dinâmico de Qual Mês Comparar */}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 20,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: '#F1F5F9',
        }}
      >
        <Text
          style={{
            color: '#64748B',
            fontSize: 11,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            marginBottom: 8,
          }}
        >
          Comparando {monthA.shortLabel} contra:
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {months
            .filter((m) => m.id !== comparisonMonthAId)
            .map((m) => {
              const isSelected = m.id === comparisonMonthBId;
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setComparisonMonths(comparisonMonthAId, m.id);
                  }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: isSelected ? '#059669' : '#F1F5F9',
                    borderColor: isSelected ? '#059669' : '#E2E8F0',
                  }}
                >
                  <Calendar
                    size={12}
                    color={isSelected ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginLeft: 6,
                      color: isSelected ? '#FFFFFF' : '#334155',
                    }}
                  >
                    vs {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
        </ScrollView>
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Banner Geral do Carrinho Comparando os 2 Meses Escolhidos */}
        <MonthComparisonBanner
          currentTotal={totalA}
          previousTotal={totalB}
          currentMonthName={monthA.label}
          previousMonthName={monthB.label}
        />

        {/* Cards Rápidos de Economia & Inflação */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#A7F3D0',
              borderRadius: 16,
              padding: 14,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 4,
              }}
            >
              <TrendingDown size={16} color="#059669" />
              <Text
                style={{
                  color: '#047857',
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 6,
                }}
              >
                Economia Achada
              </Text>
            </View>
            <Text
              style={{
                color: '#0F172A',
                fontSize: 19,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              {formatCurrencyBRL(totalSaved)}
            </Text>
            <Text
              style={{
                color: '#64748B',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_400Regular',
                marginTop: 2,
              }}
            >
              {cheaperItems.length} itens mais baratos vs {monthB.shortLabel}
            </Text>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#FECDD3',
              borderRadius: 16,
              padding: 14,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 4,
              }}
            >
              <TrendingUp size={16} color="#DC2626" />
              <Text
                style={{
                  color: '#BE123C',
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 6,
                }}
              >
                Subiram de Preço
              </Text>
            </View>
            <Text
              style={{
                color: '#0F172A',
                fontSize: 19,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              {formatCurrencyBRL(totalExtraCost)}
            </Text>
            <Text
              style={{
                color: '#64748B',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_400Regular',
                marginTop: 2,
              }}
            >
              {expensiveItems.length} itens inflacionados vs {monthB.shortLabel}
            </Text>
          </View>
        </View>

        {/* Filtros em Pílula */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16 }}
          contentContainerStyle={{ gap: 8 }}
        >
          <TouchableOpacity
            onPress={() => setActiveFilter('all')}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor: activeFilter === 'all' ? '#059669' : '#FFFFFF',
              borderColor: activeFilter === 'all' ? '#059669' : '#E2E8F0',
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_700Bold',
                color: activeFilter === 'all' ? '#FFFFFF' : '#334155',
              }}
            >
              Todos ({analyzedItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('cheaper')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor:
                activeFilter === 'cheaper' ? '#059669' : '#ECFDF5',
              borderColor: activeFilter === 'cheaper' ? '#059669' : '#A7F3D0',
            }}
          >
            <TrendingDown
              size={14}
              color={activeFilter === 'cheaper' ? '#FFFFFF' : '#059669'}
            />
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 6,
                color: activeFilter === 'cheaper' ? '#FFFFFF' : '#047857',
              }}
            >
              Mais Baratos ({cheaperItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('expensive')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor:
                activeFilter === 'expensive' ? '#E11D48' : '#FFF1F2',
              borderColor: activeFilter === 'expensive' ? '#E11D48' : '#FECDD3',
            }}
          >
            <TrendingUp
              size={14}
              color={activeFilter === 'expensive' ? '#FFFFFF' : '#DC2626'}
            />
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 6,
                color: activeFilter === 'expensive' ? '#FFFFFF' : '#BE123C',
              }}
            >
              Subiram ({expensiveItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('stable')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor:
                activeFilter === 'stable' ? '#334155' : '#F1F5F9',
              borderColor: activeFilter === 'stable' ? '#334155' : '#E2E8F0',
            }}
          >
            <Minus
              size={14}
              color={activeFilter === 'stable' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 6,
                color: activeFilter === 'stable' ? '#FFFFFF' : '#334155',
              }}
            >
              Estáveis ({stableItems.length})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Lista Detalhada Lado a Lado */}
        <View style={{ gap: 10 }}>
          {filteredItems.map((item) => (
            <View
              key={item.id}
              style={{
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                borderRadius: 16,
                padding: 16,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                }}
              >
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text
                    style={{
                      color: '#0F172A',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={{
                      color: '#64748B',
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_500Medium',
                    }}
                  >
                    Qtd: {item.quantity} {item.unit}
                  </Text>
                </View>

                {item.status === 'cheaper' && (
                  <View
                    style={{
                      backgroundColor: '#ECFDF5',
                      borderWidth: 1,
                      borderColor: '#A7F3D0',
                      paddingHorizontal: 10,
                      paddingVertical: 2,
                      borderRadius: 999,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <TrendingDown size={12} color="#059669" />
                    <Text
                      style={{
                        color: '#047857',
                        fontSize: 12,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginLeft: 4,
                      }}
                    >
                      {item.percent}%
                    </Text>
                  </View>
                )}

                {item.status === 'expensive' && (
                  <View
                    style={{
                      backgroundColor: '#FFF1F2',
                      borderWidth: 1,
                      borderColor: '#FECDD3',
                      paddingHorizontal: 10,
                      paddingVertical: 2,
                      borderRadius: 999,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <TrendingUp size={12} color="#DC2626" />
                    <Text
                      style={{
                        color: '#BE123C',
                        fontSize: 12,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginLeft: 4,
                      }}
                    >
                      +{item.percent}%
                    </Text>
                  </View>
                )}

                {item.status === 'stable' && (
                  <View
                    style={{
                      backgroundColor: '#F1F5F9',
                      borderWidth: 1,
                      borderColor: '#E2E8F0',
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 999,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <Minus size={12} color="#64748B" />
                    <Text
                      style={{
                        color: '#475569',
                        fontSize: 12,
                        fontFamily: 'SpaceGrotesk_500Medium',
                        marginLeft: 4,
                      }}
                    >
                      Estável
                    </Text>
                  </View>
                )}

                {item.status === 'new' && (
                  <View
                    style={{
                      backgroundColor: '#F3E8FF',
                      borderWidth: 1,
                      borderColor: '#E9D5FF',
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 999,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <Sparkles size={12} color="#7C3AED" />
                    <Text
                      style={{
                        color: '#6D28D9',
                        fontSize: 12,
                        fontFamily: 'SpaceGrotesk_600SemiBold',
                        marginLeft: 4,
                      }}
                    >
                      Novo
                    </Text>
                  </View>
                )}
              </View>

              {/* Lado a Lado: Mês B vs Mês A */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#F1F5F9',
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <View>
                  <Text
                    style={{
                      color: '#64748B',
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_500Medium',
                    }}
                  >
                    {monthB.shortLabel}
                  </Text>
                  <Text
                    style={{
                      color: '#334155',
                      fontSize: 15,
                      fontFamily: 'SpaceGrotesk_600SemiBold',
                    }}
                  >
                    {item.priceInB ? formatCurrencyBRL(item.priceInB) : '—'}
                  </Text>
                </View>

                <ArrowRight size={16} color="#94A3B8" />

                <View>
                  <Text
                    style={{
                      color: '#64748B',
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_500Medium',
                    }}
                  >
                    {monthA.shortLabel} (Atual)
                  </Text>
                  <Text
                    style={{
                      color: '#0F172A',
                      fontSize: 15,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    {formatCurrencyBRL(item.price)}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text
                    style={{
                      color: '#64748B',
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_500Medium',
                    }}
                  >
                    Impacto no Bolso
                  </Text>
                  <Text
                    style={{
                      fontSize: 15,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      color:
                        item.diff < 0
                          ? '#059669'
                          : item.diff > 0
                          ? '#E11D48'
                          : '#475569',
                    }}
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
