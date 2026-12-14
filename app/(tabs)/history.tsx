import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BarChart3,
  Receipt,
  TrendingDown,
  TrendingUp,
  Search,
  ChevronRight,
  Sparkles,
  PieChart,
  X,
  Store,
  Calendar,
  QrCode,
  Barcode,
  Copy,
  RotateCcw,
  Database,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useShoppingStore, HistoricalPurchase } from '../../src/store/shoppingStore';
import { formatCurrencyBRL } from '../../src/services/pricingService';
import { PriceBadge } from '../../src/components/PriceBadge';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../../src/utils/haptics';
import {
  AnimatedChartBar,
  ScreenTransition,
  StaggeredReveal,
} from '../../src/components/motion/MotionPrimitives';

type TabView = 'dashboard' | 'receipts';

export default function HistoryScreen() {
  const router = useRouter();
  const {
    months,
    purchases,
    trackedProducts,
    selectedPurchase,
    isDemoData,
    setSelectedPurchase,
    cloneSpecificMonthList,
    getMonthlyAverages,
    resetAllData,
    restoreDemoData,
  } = useShoppingStore();

  const [activeTab, setActiveTab] = useState<TabView>('dashboard');
  const [selectedChartMonthId, setSelectedChartMonthId] = useState<string>(
    months[0]?.id || '2026-11'
  );
  const [selectedProductIndex, setSelectedProductIndex] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMonthId, setFilterMonthId] = useState<string>('all');
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);

  const { average, lowestMonth } = getMonthlyAverages();
  const activeChartMonth = months.find((m) => m.id === selectedChartMonthId) || months[0];
  const activeTrackedProduct = trackedProducts[selectedProductIndex] || trackedProducts[0];

  // Meses em ordem cronológica (Jun -> Nov) para o gráfico de evolução
  const chronologicalMonths = [...months].reverse();

  // Filtra as compras salvas
  const filteredPurchases = purchases.filter((p) => {
    const matchesSearch =
      p.storeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.items.some((i) => i.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesMonth =
      filterMonthId === 'all' || p.monthId === filterMonthId;

    return matchesSearch && matchesMonth;
  });

  const handleOpenPurchase = (purchase: HistoricalPurchase) => {
    triggerSelectionHaptic();
    setSelectedPurchase(purchase);
    setDetailModalOpen(true);
  };

  const handleCloneToCurrent = (purchase: HistoricalPurchase) => {
    triggerSuccessHaptic();
    cloneSpecificMonthList(purchase.monthId);
    setDetailModalOpen(false);
    Alert.alert(
      'Itens Importados!',
      `Os ${purchase.items.length} itens desta compra foram clonados para sua lista de compras atual.`,
      [
        {
          text: 'Ver Minha Lista',
          onPress: () => router.replace('/(tabs)'),
        },
        { text: 'Continuar Aqui', style: 'cancel' },
      ]
    );
  };

  const handleSelectMonthBar = (monthId: string) => {
    triggerSelectionHaptic();
    setSelectedChartMonthId(monthId);
  };

  const handleToggleDatabase = () => {
    if (isDemoData || purchases.length > 0) {
      resetAllData();
      triggerSuccessHaptic();
    } else {
      restoreDemoData();
      triggerSuccessHaptic();
    }
  };

  // Altura máxima para as barras do gráfico
  const maxMonthAmount = Math.max(...months.map((m) => m.totalAmount), 100);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }} edges={['top', 'left', 'right']}>
      {/* Cabeçalho Responsivo */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <View style={{ flex: 1, marginRight: 4 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#047857',
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_700Bold',
              textTransform: 'uppercase',
              letterSpacing: 0.8,
            }}
          >
            Inteligência Financeira
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              color: '#0F172A',
              fontSize: 21,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}
          >
            Evolução & Histórico
          </Text>
        </View>

        <TouchableOpacity
          testID="btn-history-reset-db"
          activeOpacity={0.7}
          onPress={handleToggleDatabase}
          style={{
            backgroundColor: isDemoData || purchases.length > 0 ? '#FEF2F2' : '#ECFDF5',
            borderColor: isDemoData || purchases.length > 0 ? '#FECACA' : '#A7F3D0',
            borderWidth: 1,
            height: 36,
            paddingHorizontal: 10,
            borderRadius: 10,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {isDemoData || purchases.length > 0 ? (
            <>
              <RotateCcw size={14} color="#DC2626" />
              <Text
                style={{
                  color: '#B91C1C',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 5,
                }}
              >
                Zerar Base
              </Text>
            </>
          ) : (
            <>
              <Database size={14} color="#059669" />
              <Text
                style={{
                  color: '#047857',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 5,
                }}
              >
                Restaurar Demo
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Seletor Segmentado: Dashboard vs Comprovantes */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 8,
          backgroundColor: '#FFFFFF',
          borderBottomWidth: 1,
          borderBottomColor: '#F1F5F9',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#F1F5F9',
            padding: 4,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: '#E2E8F0',
          }}
        >
          <TouchableOpacity
            testID="tab-dashboard"
            activeOpacity={0.7}
            onPress={() => setActiveTab('dashboard')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 9,
              paddingHorizontal: 6,
              borderRadius: 11,
              backgroundColor: activeTab === 'dashboard' ? '#FFFFFF' : 'transparent',
            }}
          >
            <BarChart3
              size={16}
              color={activeTab === 'dashboard' ? '#059669' : '#64748B'}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontSize: 13,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 6,
                color: activeTab === 'dashboard' ? '#0F172A' : '#64748B',
              }}
            >
              Dashboard Mensal
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="tab-receipts"
            activeOpacity={0.7}
            onPress={() => setActiveTab('receipts')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 9,
              paddingHorizontal: 6,
              borderRadius: 11,
              backgroundColor: activeTab === 'receipts' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Receipt
              size={16}
              color={activeTab === 'receipts' ? '#059669' : '#64748B'}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontSize: 13,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 6,
                color: activeTab === 'receipts' ? '#0F172A' : '#64748B',
              }}
            >
              Comprovantes ({purchases.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 16, paddingTop: 14 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
      >
        <ScreenTransition transitionKey={activeTab}>
        {activeTab === 'dashboard' ? (
          /* ================= ABA 1: DASHBOARD ANALÍTICO ================= */
          <View>
            {/* Gráfico Interativo de Barras dos Últimos 6 Meses */}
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
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <View style={{ flex: 1, minWidth: 140 }}>
                  <Text
                    style={{
                      color: '#64748B',
                      fontSize: 10,
                      fontFamily: 'SpaceGrotesk_600SemiBold',
                      textTransform: 'uppercase',
                      letterSpacing: 0.6,
                    }}
                  >
                    Evolução dos Gastos
                  </Text>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{
                      color: '#0F172A',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    {months.length > 1 ? `Últimos ${months.length} Meses` : 'Mês Atual'}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: '#ECFDF5',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: '#A7F3D0',
                  }}
                >
                  <Text
                    style={{
                      color: '#047857',
                      fontSize: 11,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    Média: {formatCurrencyBRL(average)}
                  </Text>
                </View>
              </View>

              {/* Área das Barras */}
              <View
                style={{
                  height: 160,
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  justifyContent: 'space-around',
                  paddingTop: 18,
                  paddingBottom: 8,
                  paddingHorizontal: 2,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F1F5F9',
                }}
              >
                {chronologicalMonths.map((m, barIdx) => {
                  const isSelected = m.id === activeChartMonth?.id;
                  const barHeight = Math.max(
                    18,
                    Math.round((m.totalAmount / maxMonthAmount) * 95)
                  );
                  const isLowest = m.id === lowestMonth.id && months.length > 1;

                  return (
                    <TouchableOpacity
                      key={m.id}
                      activeOpacity={0.7}
                      onPress={() => handleSelectMonthBar(m.id)}
                      style={{
                        alignItems: 'center',
                        flex: 1,
                        paddingHorizontal: 2,
                      }}
                    >
                      {/* Valor Flutuante se selecionado */}
                      {isSelected ? (
                        <View
                          style={{
                            backgroundColor: '#0F172A',
                            paddingHorizontal: 5,
                            paddingVertical: 2,
                            borderRadius: 6,
                            marginBottom: 6,
                          }}
                        >
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={{
                              color: '#FFFFFF',
                              fontSize: 9,
                              fontFamily: 'SpaceGrotesk_700Bold',
                            }}
                          >
                            R${Math.round(m.totalAmount)}
                          </Text>
                        </View>
                      ) : (
                        <View style={{ height: 20 }} />
                      )}

                      {/* A Barra (cresce da base com mola escalonada) */}
                      <AnimatedChartBar
                        targetHeight={barHeight}
                        delay={barIdx * 55}
                        width={24}
                        isSelected={isSelected}
                        color={
                          isSelected
                            ? '#059669'
                            : isLowest
                            ? '#6EE7B7'
                            : '#E2E8F0'
                        }
                      />

                      {/* Nome do Mês */}
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 11,
                          fontFamily: 'SpaceGrotesk_700Bold',
                          marginTop: 6,
                          color: isSelected ? '#059669' : '#64748B',
                        }}
                      >
                        {m.shortLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Detalhes do Mês Clicado no Gráfico */}
              {activeChartMonth && (
                <View
                  style={{
                    paddingTop: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: '#64748B',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_500Medium',
                      }}
                    >
                      Mês Selecionado:
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        color: '#0F172A',
                        fontSize: 16,
                        fontFamily: 'SpaceGrotesk_700Bold',
                      }}
                    >
                      {activeChartMonth.label}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        color: '#059669',
                        fontSize: 18,
                        fontFamily: 'SpaceGrotesk_700Bold',
                      }}
                    >
                      {formatCurrencyBRL(activeChartMonth.totalAmount)}
                    </Text>
                    {activeChartMonth.savingsVsPrevious !== undefined && (
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 11,
                          fontFamily: 'SpaceGrotesk_700Bold',
                          color:
                            activeChartMonth.savingsVsPrevious < 0
                              ? '#047857'
                              : activeChartMonth.savingsVsPrevious > 0
                              ? '#B91C1C'
                              : '#64748B',
                        }}
                      >
                        {activeChartMonth.savingsVsPrevious < 0
                          ? `Economizou ${formatCurrencyBRL(Math.abs(activeChartMonth.savingsVsPrevious))}`
                          : activeChartMonth.savingsVsPrevious > 0
                          ? `+${formatCurrencyBRL(activeChartMonth.savingsVsPrevious)} mais caro`
                          : 'Preço Estável'}
                      </Text>
                    )}
                  </View>
                </View>
              )}
            </View>

            {/* Raio-X de Preço por Produto (Product Price Tracker) */}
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
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Sparkles size={17} color="#059669" />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{
                      color: '#0F172A',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginLeft: 8,
                      flex: 1,
                    }}
                  >
                    Raio-X de Preço por Produto
                  </Text>
                </View>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 11,
                    fontFamily: 'SpaceGrotesk_500Medium',
                    marginLeft: 8,
                  }}
                >
                  6 meses
                </Text>
              </View>

              {!activeTrackedProduct ? (
                <View
                  style={{
                    backgroundColor: '#F8FAFC',
                    borderRadius: 14,
                    padding: 18,
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: '#334155',
                      fontSize: 14,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      textAlign: 'center',
                    }}
                  >
                    Base zerada para testes
                  </Text>
                  <Text
                    style={{
                      color: '#64748B',
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_400Regular',
                      textAlign: 'center',
                      marginTop: 4,
                    }}
                  >
                    Escaneie notas fiscais ou restaure a base demo para ver a curva histórica de cada produto.
                  </Text>
                </View>
              ) : (
                <>
                  {/* Seletor Horizontal de Produtos */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginBottom: 12 }}
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {trackedProducts.map((p, idx) => {
                      const isSelected = selectedProductIndex === idx;
                      return (
                        <TouchableOpacity
                          key={p.name}
                          onPress={() => {
                            triggerSelectionHaptic();
                            setSelectedProductIndex(idx);
                          }}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 7,
                            borderRadius: 999,
                            borderWidth: 1,
                            backgroundColor: isSelected ? '#059669' : '#F8FAFC',
                            borderColor: isSelected ? '#059669' : '#E2E8F0',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontFamily: 'SpaceGrotesk_700Bold',
                              color: isSelected ? '#FFFFFF' : '#334155',
                            }}
                          >
                            {p.name.split(' ')[0]} {p.name.split(' ')[1] || ''}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  {/* Detalhes do Produto Ativo */}
                  <View
                    style={{
                      backgroundColor: '#F8FAFC',
                      borderRadius: 16,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: '#E2E8F0',
                      marginBottom: 12,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        marginBottom: 12,
                        gap: 8,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          numberOfLines={2}
                          style={{
                            color: '#0F172A',
                            fontSize: 14,
                            fontFamily: 'SpaceGrotesk_700Bold',
                          }}
                        >
                          {activeTrackedProduct.name}
                        </Text>
                        <Text
                          style={{
                            color: '#64748B',
                            fontSize: 11,
                            fontFamily: 'SpaceGrotesk_500Medium',
                            marginTop: 2,
                          }}
                        >
                          Categoria: {activeTrackedProduct.category}
                        </Text>
                      </View>

                      <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          style={{
                            color: '#0F172A',
                            fontSize: 16,
                            fontFamily: 'SpaceGrotesk_700Bold',
                          }}
                        >
                          {formatCurrencyBRL(activeTrackedProduct.currentPrice)}
                        </Text>
                        <View
                          style={{
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderRadius: 999,
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 4,
                            backgroundColor:
                              activeTrackedProduct.priceTrendPercent < 0
                                ? '#D1FAE5'
                                : '#FEE2E2',
                          }}
                        >
                          {activeTrackedProduct.priceTrendPercent < 0 ? (
                            <TrendingDown size={11} color="#059669" />
                          ) : (
                            <TrendingUp size={11} color="#DC2626" />
                          )}
                          <Text
                            style={{
                              fontSize: 10,
                              fontFamily: 'SpaceGrotesk_700Bold',
                              marginLeft: 3,
                              color:
                                activeTrackedProduct.priceTrendPercent < 0
                                  ? '#047857'
                                  : '#B91C1C',
                            }}
                          >
                            {activeTrackedProduct.priceTrendPercent > 0 ? '+' : ''}
                            {activeTrackedProduct.priceTrendPercent}%
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Grade Histórica Responsiva 3x2 (evita encavalar em 320px) */}
                    <View
                      style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        rowGap: 8,
                        paddingTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: '#E2E8F0',
                      }}
                    >
                      {activeTrackedProduct.history.map((h) => {
                        const isLowest = h.price === activeTrackedProduct.lowestPrice;
                        const isHighest = h.price === activeTrackedProduct.highestPrice;

                        return (
                          <View
                            key={h.monthId}
                            style={{
                              width: '31.5%',
                              backgroundColor: '#FFFFFF',
                              borderRadius: 10,
                              paddingVertical: 6,
                              paddingHorizontal: 4,
                              alignItems: 'center',
                              borderWidth: 1,
                              borderColor: isLowest
                                ? '#A7F3D0'
                                : isHighest
                                ? '#FECACA'
                                : '#E2E8F0',
                            }}
                          >
                            <Text
                              numberOfLines={1}
                              style={{
                                color: '#64748B',
                                fontSize: 10,
                                fontFamily: 'SpaceGrotesk_700Bold',
                                textTransform: 'uppercase',
                              }}
                            >
                              {h.monthLabel}
                            </Text>
                            <Text
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              style={{
                                fontSize: 12,
                                fontFamily: 'SpaceGrotesk_700Bold',
                                marginTop: 2,
                                color: isLowest
                                  ? '#047857'
                                  : isHighest
                                  ? '#B91C1C'
                                  : '#1E293B',
                              }}
                            >
                              {formatCurrencyBRL(h.price)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 6,
                      paddingHorizontal: 2,
                    }}
                  >
                    <Text
                      style={{
                        color: '#64748B',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_500Medium',
                      }}
                    >
                      Menor:{' '}
                      <Text style={{ color: '#047857', fontFamily: 'SpaceGrotesk_700Bold' }}>
                        {formatCurrencyBRL(activeTrackedProduct.lowestPrice)}
                      </Text>
                    </Text>
                    <Text
                      style={{
                        color: '#64748B',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_500Medium',
                      }}
                    >
                      Maior:{' '}
                      <Text style={{ color: '#B91C1C', fontFamily: 'SpaceGrotesk_700Bold' }}>
                        {formatCurrencyBRL(activeTrackedProduct.highestPrice)}
                      </Text>
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* Divisão de Gastos por Categoria */}
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderWidth: 1,
                borderRadius: 20,
                padding: 16,
                marginBottom: 20,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                <PieChart size={17} color="#059669" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#0F172A',
                    fontSize: 16,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                    flex: 1,
                  }}
                >
                  Gastos por Categoria ({activeChartMonth?.shortLabel || 'Nov'}/26)
                </Text>
              </View>

              {!activeChartMonth || activeChartMonth.categoriesBreakdown.length === 0 ? (
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_400Regular',
                  }}
                >
                  Nenhum gasto categorizado neste mês ainda.
                </Text>
              ) : (
                <View style={{ gap: 12 }}>
                  {activeChartMonth.categoriesBreakdown.map((cat) => (
                    <View key={cat.name}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 4,
                          gap: 8,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            color: '#334155',
                            fontSize: 13,
                            fontFamily: 'SpaceGrotesk_600SemiBold',
                            flex: 1,
                          }}
                        >
                          {cat.name}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: '#0F172A',
                            fontSize: 12,
                            fontFamily: 'SpaceGrotesk_700Bold',
                          }}
                        >
                          {formatCurrencyBRL(cat.amount)} ({cat.percent}%)
                        </Text>
                      </View>
                      <View
                        style={{
                          width: '100%',
                          height: 9,
                          backgroundColor: '#F1F5F9',
                          borderRadius: 999,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            width: `${cat.percent}%`,
                            height: '100%',
                            backgroundColor: cat.color,
                            borderRadius: 999,
                          }}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        ) : (
          /* ================= ABA 2: COMPROVANTES INTERATIVOS ================= */
          <View>
            {/* Barra de Pesquisa */}
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderWidth: 1,
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 10,
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <Search size={18} color="#94A3B8" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Buscar por mercado ou produto..."
                placeholderTextColor="#94A3B8"
                style={{
                  flex: 1,
                  marginLeft: 8,
                  color: '#0F172A',
                  fontSize: 14,
                  fontFamily: 'SpaceGrotesk_400Regular',
                }}
              />
            </View>

            {/* Filtros em Pílulas por Mês */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 14 }}
              contentContainerStyle={{ gap: 8 }}
            >
              <TouchableOpacity
                onPress={() => setFilterMonthId('all')}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  backgroundColor: filterMonthId === 'all' ? '#059669' : '#FFFFFF',
                  borderColor: filterMonthId === 'all' ? '#059669' : '#E2E8F0',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    color: filterMonthId === 'all' ? '#FFFFFF' : '#334155',
                  }}
                >
                  Todos ({purchases.length})
                </Text>
              </TouchableOpacity>

              {months.map((m) => {
                const isSelected = filterMonthId === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => setFilterMonthId(m.id)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 999,
                      borderWidth: 1,
                      backgroundColor: isSelected ? '#059669' : '#FFFFFF',
                      borderColor: isSelected ? '#059669' : '#E2E8F0',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        color: isSelected ? '#FFFFFF' : '#334155',
                      }}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Lista de Compras Clicáveis */}
            <View style={{ gap: 10 }}>
              {filteredPurchases.length === 0 ? (
                <View
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderWidth: 1,
                    borderRadius: 20,
                    padding: 28,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Receipt size={34} color="#CBD5E1" />
                  <Text
                    style={{
                      color: '#334155',
                      fontSize: 15,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginTop: 8,
                      textAlign: 'center',
                    }}
                  >
                    Nenhum comprovante encontrado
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
                    Escaneie um cupom fiscal na aba Escanear ou restaure os dados demo.
                  </Text>
                </View>
              ) : (
                filteredPurchases.map((entry, entryIdx) => (
                  <StaggeredReveal key={entry.id} index={entryIdx}>
                  <TouchableOpacity
                    testID={`receipt-card-${entry.id}`}
                    activeOpacity={0.7}
                    onPress={() => handleOpenPurchase(entry)}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderWidth: 1,
                      borderRadius: 18,
                      padding: 14,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        flex: 1,
                        marginRight: 10,
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 12,
                          backgroundColor: '#ECFDF5',
                          borderColor: '#D1FAE5',
                          borderWidth: 1,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 10,
                          flexShrink: 0,
                        }}
                      >
                        <Receipt size={18} color="#059669" />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: '#0F172A',
                            fontSize: 14,
                            fontFamily: 'SpaceGrotesk_700Bold',
                          }}
                        >
                          {entry.storeName}
                        </Text>

                        <Text
                          numberOfLines={1}
                          style={{
                            color: '#64748B',
                            fontSize: 11,
                            fontFamily: 'SpaceGrotesk_500Medium',
                            marginTop: 2,
                          }}
                        >
                          {entry.date} • {entry.items.length} produtos
                        </Text>

                        <Text
                          numberOfLines={1}
                          style={{
                            color: '#94A3B8',
                            fontSize: 10,
                            fontFamily: 'SpaceGrotesk_400Regular',
                            marginTop: 2,
                          }}
                        >
                          {entry.origin === 'qr_nfce'
                            ? 'QR Code NFC-e'
                            : 'Gemini IA Foto'}
                        </Text>
                      </View>
                    </View>

                    <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={{
                          color: '#0F172A',
                          fontSize: 15,
                          fontFamily: 'SpaceGrotesk_700Bold',
                        }}
                      >
                        {formatCurrencyBRL(entry.total)}
                      </Text>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginTop: 4,
                        }}
                      >
                        <Text
                          style={{
                            color: '#059669',
                            fontSize: 11,
                            fontFamily: 'SpaceGrotesk_700Bold',
                            marginRight: 2,
                          }}
                        >
                          Ver itens
                        </Text>
                        <ChevronRight size={13} color="#059669" />
                      </View>
                    </View>
                  </TouchableOpacity>
                  </StaggeredReveal>
                ))
              )}
            </View>
          </View>
        )}
        </ScreenTransition>
      </ScrollView>

      {/* Modal Completo de Detalhes do Comprovante */}
      <Modal
        visible={detailModalOpen && !!selectedPurchase}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setDetailModalOpen(false)}
      >
        {selectedPurchase && (
          <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
            {/* Barra Superior */}
            <View
              style={{
                paddingHorizontal: 16,
                paddingTop: 12,
                paddingBottom: 14,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottomWidth: 1,
                borderBottomColor: '#E2E8F0',
                backgroundColor: '#FFFFFF',
              }}
            >
              <TouchableOpacity
                onPress={() => setDetailModalOpen(false)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                }}
              >
                <X size={20} color="#0F172A" />
              </TouchableOpacity>

              <Text
                style={{
                  color: '#0F172A',
                  fontSize: 17,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                Detalhes do Cupom
              </Text>

              <View style={{ width: 38 }} />
            </View>

            <ScrollView
              style={{ flex: 1, paddingHorizontal: 16, paddingTop: 14 }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 110 }}
            >
              {/* Cartão do Estabelecimento */}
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
                <View style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <Store size={18} color="#059669" />
                    <Text
                      numberOfLines={2}
                      style={{
                        color: '#0F172A',
                        fontSize: 17,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginLeft: 8,
                        flex: 1,
                      }}
                    >
                      {selectedPurchase.storeName}
                    </Text>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginTop: 4,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: '#F1F5F9',
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 999,
                      }}
                    >
                      <Calendar size={12} color="#64748B" />
                      <Text
                        style={{
                          color: '#475569',
                          fontSize: 11,
                          fontFamily: 'SpaceGrotesk_600SemiBold',
                          marginLeft: 5,
                        }}
                      >
                        {selectedPurchase.date}
                      </Text>
                    </View>

                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: '#ECFDF5',
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: '#D1FAE5',
                      }}
                    >
                      {selectedPurchase.origin === 'qr_nfce' ? (
                        <>
                          <QrCode size={12} color="#059669" />
                          <Text
                            style={{
                              color: '#047857',
                              fontSize: 11,
                              fontFamily: 'SpaceGrotesk_700Bold',
                              marginLeft: 4,
                            }}
                          >
                            QR Code NFC-e
                          </Text>
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} color="#7C3AED" />
                          <Text
                            style={{
                              color: '#6D28D9',
                              fontSize: 11,
                              fontFamily: 'SpaceGrotesk_700Bold',
                              marginLeft: 4,
                            }}
                          >
                            Gemini IA Foto
                          </Text>
                        </>
                      )}
                    </View>
                  </View>
                </View>

                <View
                  style={{
                    paddingTop: 12,
                    borderTopWidth: 1,
                    borderTopColor: '#F1F5F9',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: '#64748B',
                        fontSize: 10,
                        fontFamily: 'SpaceGrotesk_600SemiBold',
                        textTransform: 'uppercase',
                      }}
                    >
                      Total do Cupom
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        color: '#059669',
                        fontSize: 24,
                        fontFamily: 'SpaceGrotesk_700Bold',
                      }}
                    >
                      {formatCurrencyBRL(selectedPurchase.total)}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={{
                        color: '#64748B',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_500Medium',
                      }}
                    >
                      Volume
                    </Text>
                    <Text
                      style={{
                        color: '#0F172A',
                        fontSize: 16,
                        fontFamily: 'SpaceGrotesk_700Bold',
                      }}
                    >
                      {selectedPurchase.items.length} produtos
                    </Text>
                  </View>
                </View>

                {selectedPurchase.nfeAccessKey && (
                  <View
                    style={{
                      marginTop: 12,
                      backgroundColor: '#F8FAFC',
                      borderWidth: 1,
                      borderColor: '#E2E8F0',
                      borderRadius: 12,
                      padding: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <Barcode size={14} color="#64748B" />
                    <Text
                      numberOfLines={1}
                      style={{
                        color: '#64748B',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_400Regular',
                        marginLeft: 8,
                        flex: 1,
                      }}
                    >
                      Chave: {selectedPurchase.nfeAccessKey}
                    </Text>
                  </View>
                )}
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                }}
              >
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 16,
                    fontFamily: 'SpaceGrotesk_700Bold',
                  }}
                >
                  Produtos no Cupom ({selectedPurchase.items.length})
                </Text>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 11,
                    fontFamily: 'SpaceGrotesk_500Medium',
                  }}
                >
                  Preços da época
                </Text>
              </View>

              <View style={{ gap: 10 }}>
                {selectedPurchase.items.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderWidth: 1,
                      borderRadius: 16,
                      padding: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 10 }}>
                      <Text
                        numberOfLines={2}
                        style={{
                          color: '#0F172A',
                          fontSize: 14,
                          fontFamily: 'SpaceGrotesk_700Bold',
                          marginBottom: 4,
                        }}
                      >
                        {item.name}
                      </Text>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 6,
                        }}
                      >
                        <Text
                          style={{
                            color: '#64748B',
                            fontSize: 11,
                            fontFamily: 'SpaceGrotesk_500Medium',
                          }}
                        >
                          {item.quantity} {item.unit} × {formatCurrencyBRL(item.unitPrice)}
                        </Text>
                        <PriceBadge
                          currentPrice={item.unitPrice}
                          previousPrice={item.previousPrice}
                        />
                      </View>
                    </View>

                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        color: '#0F172A',
                        fontSize: 15,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        flexShrink: 0,
                      }}
                    >
                      {formatCurrencyBRL(item.totalPrice)}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>

            {/* Botão Fixo Inferior */}
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: '#FFFFFF',
                borderTopWidth: 1,
                borderTopColor: '#E2E8F0',
                paddingHorizontal: 16,
                paddingVertical: 12,
              }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleCloneToCurrent(selectedPurchase)}
                style={{
                  backgroundColor: '#059669',
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Copy size={17} color="#FFFFFF" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#FFFFFF',
                    fontSize: 15,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Clonar esta Cesta para a Lista Atual
                </Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}
