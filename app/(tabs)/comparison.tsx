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
  ArrowUpDown,
} from 'lucide-react-native';
import { useShoppingStore } from '../../src/store/shoppingStore';
import { MonthComparisonBanner } from '../../src/components/MonthComparisonBanner';
import { formatCurrencyBRL } from '../../src/services/pricingService';
import { triggerSelectionHaptic } from '../../src/utils/haptics';
import {
  ScreenTransition,
  StaggeredReveal,
} from '../../src/components/motion/MotionPrimitives';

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
  const monthB =
    months.find((m) => m.id === comparisonMonthBId) ||
    months[1] ||
    months[0];

  const activeMonthId = months.find((m) => m.status === 'active')?.id;
  const totalA =
    comparisonMonthAId === activeMonthId ? getCurrentTotal() : monthA.totalAmount;
  const totalB =
    months.length > 1 && monthB.id !== monthA.id ? monthB.totalAmount : 0;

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

  const otherMonths = months.filter((m) => m.id !== comparisonMonthAId);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      edges={['top', 'left', 'right']}
    >
      {/* Cabeçalho */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
        }}
      >
        <Text
          style={{
            color: '#047857',
            fontSize: 11,
            fontFamily: 'SpaceGrotesk_700Bold',
            textTransform: 'uppercase',
            letterSpacing: 0.6,
          }}
        >
          Inteligência de Preços
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            color: '#0F172A',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}
        >
          Comparativo de Meses
        </Text>
      </View>

      {/* Seletor Dinâmico de Qual Mês Comparar */}
      {otherMonths.length > 0 && (
        <View
          style={{
            backgroundColor: '#FFFFFF',
            paddingHorizontal: 16,
            paddingVertical: 10,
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
              letterSpacing: 0.5,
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
            {otherMonths.map((m) => {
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
      )}

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 16, paddingTop: 14 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <ScreenTransition transitionKey={`${comparisonMonthAId}-${comparisonMonthBId}`}>
        {/* Banner Geral do Carrinho Comparando os 2 Meses Escolhidos */}
        <MonthComparisonBanner
          currentTotal={totalA}
          previousTotal={totalB}
          currentMonthName={monthA.shortLabel}
          previousMonthName={otherMonths.length > 0 ? monthB.shortLabel : 'Anterior'}
        />

        {/* Cards Rápidos de Economia & Inflação (Responsivos) */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#A7F3D0',
              borderRadius: 16,
              padding: 12,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 4,
              }}
            >
              <TrendingDown size={15} color="#059669" />
              <Text
                numberOfLines={1}
                style={{
                  color: '#047857',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 5,
                  flex: 1,
                }}
              >
                Economia Achada
              </Text>
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                color: '#0F172A',
                fontSize: 18,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              {formatCurrencyBRL(totalSaved)}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                color: '#64748B',
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_400Regular',
                marginTop: 2,
              }}
            >
              {cheaperItems.length} itens mais baratos
            </Text>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#FECDD3',
              borderRadius: 16,
              padding: 12,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 4,
              }}
            >
              <TrendingUp size={15} color="#DC2626" />
              <Text
                numberOfLines={1}
                style={{
                  color: '#BE123C',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 5,
                  flex: 1,
                }}
              >
                Subiram de Preço
              </Text>
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                color: '#0F172A',
                fontSize: 18,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              {formatCurrencyBRL(totalExtraCost)}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                color: '#64748B',
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_400Regular',
                marginTop: 2,
              }}
            >
              {expensiveItems.length} itens inflacionados
            </Text>
          </View>
        </View>

        {/* Filtros em Pílula */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 14 }}
          contentContainerStyle={{ gap: 8 }}
        >
          <TouchableOpacity
            onPress={() => setActiveFilter('all')}
            style={{
              paddingHorizontal: 12,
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
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor:
                activeFilter === 'cheaper' ? '#059669' : '#ECFDF5',
              borderColor: activeFilter === 'cheaper' ? '#059669' : '#A7F3D0',
            }}
          >
            <TrendingDown
              size={13}
              color={activeFilter === 'cheaper' ? '#FFFFFF' : '#059669'}
            />
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 5,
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
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor:
                activeFilter === 'expensive' ? '#E11D48' : '#FFF1F2',
              borderColor: activeFilter === 'expensive' ? '#E11D48' : '#FECDD3',
            }}
          >
            <TrendingUp
              size={13}
              color={activeFilter === 'expensive' ? '#FFFFFF' : '#DC2626'}
            />
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 5,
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
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              backgroundColor:
                activeFilter === 'stable' ? '#334155' : '#F1F5F9',
              borderColor: activeFilter === 'stable' ? '#334155' : '#E2E8F0',
            }}
          >
            <Minus
              size={13}
              color={activeFilter === 'stable' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 5,
                color: activeFilter === 'stable' ? '#FFFFFF' : '#334155',
              }}
            >
              Estáveis ({stableItems.length})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Lista Detalhada Lado a Lado */}
        {filteredItems.length === 0 ? (
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#E2E8F0',
              borderRadius: 18,
              padding: 24,
              alignItems: 'center',
            }}
          >
            <ArrowUpDown size={32} color="#94A3B8" />
            <Text
              style={{
                color: '#334155',
                fontSize: 15,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginTop: 8,
                textAlign: 'center',
              }}
            >
              Nenhum item para comparar neste filtro
            </Text>
            <Text
              style={{
                color: '#64748B',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_400Regular',
                marginTop: 4,
                textAlign: 'center',
              }}
            >
              Adicione produtos na aba Lista ou escaneie uma nota fiscal para
              comparar os preços.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {filteredItems.map((item, idx) => (
              <StaggeredReveal
                key={`${item.id}-${activeFilter}-${comparisonMonthBId}`}
                index={idx}
              >
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  borderRadius: 16,
                  padding: 14,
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
                      numberOfLines={2}
                      style={{
                        color: '#0F172A',
                        fontSize: 15,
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
                        marginTop: 2,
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
                        paddingHorizontal: 9,
                        paddingVertical: 2,
                        borderRadius: 999,
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}
                    >
                      <TrendingDown size={11} color="#059669" />
                      <Text
                        style={{
                          color: '#047857',
                          fontSize: 11,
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
                        paddingHorizontal: 9,
                        paddingVertical: 2,
                        borderRadius: 999,
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}
                    >
                      <TrendingUp size={11} color="#DC2626" />
                      <Text
                        style={{
                          color: '#BE123C',
                          fontSize: 11,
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
                      <Minus size={11} color="#64748B" />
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
                      <Sparkles size={11} color="#7C3AED" />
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
                  )}
                </View>

                {/* Grade de 3 Colunas Responsiva: Mês B vs Mês A vs Impacto */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#F8FAFC',
                    borderWidth: 1,
                    borderColor: '#F1F5F9',
                    borderRadius: 12,
                    paddingVertical: 10,
                    paddingHorizontal: 10,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: '#64748B',
                        fontSize: 10,
                        fontFamily: 'SpaceGrotesk_500Medium',
                        textTransform: 'uppercase',
                      }}
                    >
                      {monthB.shortLabel}
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        color: '#334155',
                        fontSize: 14,
                        fontFamily: 'SpaceGrotesk_600SemiBold',
                        marginTop: 2,
                      }}
                    >
                      {item.priceInB ? formatCurrencyBRL(item.priceInB) : '—'}
                    </Text>
                  </View>

                  <View style={{ paddingHorizontal: 6 }}>
                    <ArrowRight size={14} color="#94A3B8" />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: '#64748B',
                        fontSize: 10,
                        fontFamily: 'SpaceGrotesk_500Medium',
                        textTransform: 'uppercase',
                      }}
                    >
                      {monthA.shortLabel} (Atual)
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        color: '#0F172A',
                        fontSize: 14,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginTop: 2,
                      }}
                    >
                      {formatCurrencyBRL(item.price)}
                    </Text>
                  </View>

                  <View style={{ flex: 1, alignItems: 'flex-end' }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: '#64748B',
                        fontSize: 10,
                        fontFamily: 'SpaceGrotesk_500Medium',
                        textTransform: 'uppercase',
                      }}
                    >
                      Impacto
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        fontSize: 14,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginTop: 2,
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
              </StaggeredReveal>
            ))}
          </View>
        )}
        </ScreenTransition>
      </ScrollView>
    </SafeAreaView>
  );
}
