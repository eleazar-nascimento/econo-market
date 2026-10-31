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
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useShoppingStore, HistoricalPurchase } from '../../src/store/shoppingStore';
import { formatCurrencyBRL } from '../../src/services/pricingService';
import { PriceBadge } from '../../src/components/PriceBadge';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../../src/utils/haptics';

type TabView = 'dashboard' | 'receipts';

export default function HistoryScreen() {
  const router = useRouter();
  const {
    months,
    purchases,
    trackedProducts,
    selectedPurchase,
    setSelectedPurchase,
    cloneSpecificMonthList,
    getMonthlyAverages,
  } = useShoppingStore();

  const [activeTab, setActiveTab] = useState<TabView>('dashboard');
  const [selectedChartMonthId, setSelectedChartMonthId] = useState<string>('2026-11');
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

  // Altura máxima para as barras do gráfico
  const maxMonthAmount = Math.max(...months.map((m) => m.totalAmount), 360);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }} edges={['top', 'left', 'right']}>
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
            fontSize: 11,
            fontFamily: 'SpaceGrotesk_700Bold',
            textTransform: 'uppercase',
            letterSpacing: 0.8,
          }}
        >
          Inteligência Financeira
        </Text>
        <Text
          style={{
            color: '#0F172A',
            fontSize: 24,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}
        >
          Evolução & Histórico
        </Text>
      </View>

      {/* Seletor Segmentado: Dashboard vs Comprovantes */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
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
            borderRadius: 16,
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
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeTab === 'dashboard' ? '#FFFFFF' : 'transparent',
            }}
          >
            <BarChart3
              size={17}
              color={activeTab === 'dashboard' ? '#059669' : '#64748B'}
            />
            <Text
              style={{
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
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
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeTab === 'receipts' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Receipt
              size={17}
              color={activeTab === 'receipts' ? '#059669' : '#64748B'}
            />
            <Text
              style={{
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
                color: activeTab === 'receipts' ? '#0F172A' : '#64748B',
              }}
            >
              Comprovantes ({purchases.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
      >
        {activeTab === 'dashboard' ? (
          /* ================= ABA 1: DASHBOARD ANALÍTICO ================= */
          <View>
            {/* Gráfico Interativo de Barras dos Últimos 6 Meses */}
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderWidth: 1,
                borderRadius: 24,
                padding: 20,
                marginBottom: 20,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                }}
              >
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text
                    style={{
                      color: '#64748B',
                      fontSize: 11,
                      fontFamily: 'SpaceGrotesk_600SemiBold',
                      textTransform: 'uppercase',
                      letterSpacing: 0.6,
                    }}
                  >
                    Evolução dos Gastos
                  </Text>
                  <Text
                    style={{
                      color: '#0F172A',
                      fontSize: 17,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    Últimos 6 Meses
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
                  height: 170,
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  paddingTop: 20,
                  paddingBottom: 8,
                  paddingHorizontal: 4,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F1F5F9',
                }}
              >
                {chronologicalMonths.map((m) => {
                  const isSelected = m.id === selectedChartMonthId;
                  const barHeight = Math.max(24, Math.round((m.totalAmount / maxMonthAmount) * 105));
                  const isLowest = m.id === lowestMonth.id;

                  return (
                    <TouchableOpacity
                      key={m.id}
                      activeOpacity={0.7}
                      onPress={() => handleSelectMonthBar(m.id)}
                      style={{
                        alignItems: 'center',
                        flex: 1,
                      }}
                    >
                      {/* Valor Flutuante se selecionado */}
                      {isSelected ? (
                        <View
                          style={{
                            backgroundColor: '#0F172A',
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 6,
                            marginBottom: 6,
                          }}
                        >
                          <Text
                            style={{
                              color: '#FFFFFF',
                              fontSize: 10,
                              fontFamily: 'SpaceGrotesk_700Bold',
                            }}
                          >
                            R${Math.round(m.totalAmount)}
                          </Text>
                        </View>
                      ) : (
                        <View style={{ height: 22 }} />
                      )}

                      {/* A Barra */}
                      <View
                        style={{
                          height: barHeight,
                          width: 30,
                          borderTopLeftRadius: 10,
                          borderTopRightRadius: 10,
                          backgroundColor: isSelected
                            ? '#059669'
                            : isLowest
                            ? '#6EE7B7'
                            : '#E2E8F0',
                        }}
                      />

                      {/* Nome do Mês */}
                      <Text
                        style={{
                          fontSize: 12,
                          fontFamily: 'SpaceGrotesk_700Bold',
                          marginTop: 8,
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
              <View
                style={{
                  paddingTop: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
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
                    Mês Selecionado:
                  </Text>
                  <Text
                    style={{
                      color: '#0F172A',
                      fontSize: 17,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    {activeChartMonth.label}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text
                    style={{
                      color: '#059669',
                      fontSize: 20,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    {formatCurrencyBRL(activeChartMonth.totalAmount)}
                  </Text>
                  {activeChartMonth.savingsVsPrevious !== undefined && (
                    <Text
                      style={{
                        fontSize: 12,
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
            </View>

            {/* Raio-X de Preço por Produto (Product Price Tracker) */}
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderWidth: 1,
                borderRadius: 24,
                padding: 20,
                marginBottom: 20,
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
                  <Sparkles size={18} color="#059669" />
                  <Text
                    style={{
                      color: '#0F172A',
                      fontSize: 17,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginLeft: 8,
                    }}
                  >
                    Raio-X de Preço por Produto
                  </Text>
                </View>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_500Medium',
                  }}
                >
                  6 meses
                </Text>
              </View>

              {/* Seletor Horizontal de Produtos */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 14 }}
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
                        paddingHorizontal: 14,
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
                  padding: 16,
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
                  }}
                >
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text
                      style={{
                        color: '#0F172A',
                        fontSize: 15,
                        fontFamily: 'SpaceGrotesk_700Bold',
                      }}
                    >
                      {activeTrackedProduct.name}
                    </Text>
                    <Text
                      style={{
                        color: '#64748B',
                        fontSize: 12,
                        fontFamily: 'SpaceGrotesk_500Medium',
                      }}
                    >
                      Categoria: {activeTrackedProduct.category}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={{
                        color: '#0F172A',
                        fontSize: 17,
                        fontFamily: 'SpaceGrotesk_700Bold',
                      }}
                    >
                      {formatCurrencyBRL(activeTrackedProduct.currentPrice)}
                    </Text>
                    <View
                      style={{
                        paddingHorizontal: 8,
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
                        <TrendingDown size={12} color="#059669" />
                      ) : (
                        <TrendingUp size={12} color="#DC2626" />
                      )}
                      <Text
                        style={{
                          fontSize: 11,
                          fontFamily: 'SpaceGrotesk_700Bold',
                          marginLeft: 4,
                          color:
                            activeTrackedProduct.priceTrendPercent < 0
                              ? '#047857'
                              : '#B91C1C',
                        }}
                      >
                        {activeTrackedProduct.priceTrendPercent > 0 ? '+' : ''}
                        {activeTrackedProduct.priceTrendPercent}% no semestre
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Grade Histórica do Preço do Produto */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: '#E2E8F0',
                  }}
                >
                  {activeTrackedProduct.history.map((h) => {
                    const isLowest = h.price === activeTrackedProduct.lowestPrice;
                    const isHighest = h.price === activeTrackedProduct.highestPrice;

                    return (
                      <View key={h.monthId} style={{ alignItems: 'center' }}>
                        <Text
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
                          {formatCurrencyBRL(h.price).replace('R$', '').trim()}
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
                  paddingHorizontal: 4,
                }}
              >
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_500Medium',
                  }}
                >
                  Menor preço:{' '}
                  <Text style={{ color: '#047857', fontFamily: 'SpaceGrotesk_700Bold' }}>
                    {formatCurrencyBRL(activeTrackedProduct.lowestPrice)}
                  </Text>
                </Text>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_500Medium',
                  }}
                >
                  Maior preço:{' '}
                  <Text style={{ color: '#B91C1C', fontFamily: 'SpaceGrotesk_700Bold' }}>
                    {formatCurrencyBRL(activeTrackedProduct.highestPrice)}
                  </Text>
                </Text>
              </View>
            </View>

            {/* Divisão de Gastos por Categoria */}
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderWidth: 1,
                borderRadius: 24,
                padding: 20,
                marginBottom: 20,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                <PieChart size={18} color="#059669" />
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 17,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Gastos por Categoria ({activeChartMonth.shortLabel}/26)
                </Text>
              </View>

              <View style={{ gap: 12 }}>
                {activeChartMonth.categoriesBreakdown.map((cat) => (
                  <View key={cat.name}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 4,
                      }}
                    >
                      <Text
                        style={{
                          color: '#334155',
                          fontSize: 14,
                          fontFamily: 'SpaceGrotesk_600SemiBold',
                        }}
                      >
                        {cat.name}
                      </Text>
                      <Text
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
                        height: 10,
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
                borderRadius: 16,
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
                  fontSize: 15,
                  fontFamily: 'SpaceGrotesk_400Regular',
                }}
              />
            </View>

            {/* Filtros em Pílulas por Mês */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 16 }}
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
            <View style={{ gap: 12 }}>
              {filteredPurchases.length === 0 ? (
                <View
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderWidth: 1,
                    borderRadius: 20,
                    padding: 32,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Receipt size={36} color="#CBD5E1" />
                  <Text
                    style={{
                      color: '#334155',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginTop: 8,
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
                    Tente buscar por outro termo ou selecione outro mês.
                  </Text>
                </View>
              ) : (
                filteredPurchases.map((entry) => (
                  <TouchableOpacity
                    key={entry.id}
                    testID={`receipt-card-${entry.id}`}
                    activeOpacity={0.7}
                    onPress={() => handleOpenPurchase(entry)}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderWidth: 1,
                      borderRadius: 20,
                      padding: 16,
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
                        marginRight: 12,
                      }}
                    >
                      <View
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          backgroundColor: '#ECFDF5',
                          borderColor: '#D1FAE5',
                          borderWidth: 1,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12,
                        }}
                      >
                        <Receipt size={20} color="#059669" />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: '#0F172A',
                            fontSize: 15,
                            fontFamily: 'SpaceGrotesk_700Bold',
                          }}
                        >
                          {entry.storeName}
                        </Text>

                        <Text
                          style={{
                            color: '#64748B',
                            fontSize: 12,
                            fontFamily: 'SpaceGrotesk_500Medium',
                            marginTop: 2,
                          }}
                        >
                          {entry.date} • {entry.items.length} produtos
                        </Text>

                        <Text
                          style={{
                            color: '#94A3B8',
                            fontSize: 11,
                            fontFamily: 'SpaceGrotesk_400Regular',
                            marginTop: 4,
                          }}
                        >
                          {entry.origin === 'qr_nfce'
                            ? 'QR Code NFC-e'
                            : 'Gemini IA Foto'}
                        </Text>
                      </View>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      <Text
                        style={{
                          color: '#0F172A',
                          fontSize: 17,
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
                            fontSize: 12,
                            fontFamily: 'SpaceGrotesk_700Bold',
                            marginRight: 4,
                          }}
                        >
                          Ver itens
                        </Text>
                        <ChevronRight size={14} color="#059669" />
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>
        )}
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
                paddingHorizontal: 20,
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
                  width: 40,
                  height: 40,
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
                  fontSize: 18,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                Detalhes do Cupom
              </Text>

              <View style={{ width: 40 }} />
            </View>

            <ScrollView
              style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 120 }}
            >
              {/* Cartão do Estabelecimento */}
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderWidth: 1,
                  borderRadius: 24,
                  padding: 20,
                  marginBottom: 20,
                }}
              >
                <View style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <Store size={18} color="#059669" />
                    <Text
                      style={{
                        color: '#0F172A',
                        fontSize: 18,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginLeft: 8,
                      }}
                    >
                      {selectedPurchase.storeName}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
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
                      <Calendar size={13} color="#64748B" />
                      <Text
                        style={{
                          color: '#475569',
                          fontSize: 11,
                          fontFamily: 'SpaceGrotesk_600SemiBold',
                          marginLeft: 6,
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
                  }}
                >
                  <View>
                    <Text
                      style={{
                        color: '#64748B',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_600SemiBold',
                        textTransform: 'uppercase',
                      }}
                    >
                      Total do Cupom
                    </Text>
                    <Text
                      style={{
                        color: '#059669',
                        fontSize: 28,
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
                        fontSize: 17,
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
                    <Barcode size={15} color="#64748B" />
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
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 17,
                    fontFamily: 'SpaceGrotesk_700Bold',
                  }}
                >
                  Produtos no Cupom ({selectedPurchase.items.length})
                </Text>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 12,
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
                      padding: 14,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 12 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          marginBottom: 4,
                          gap: 6,
                        }}
                      >
                        <Text
                          style={{
                            color: '#0F172A',
                            fontSize: 15,
                            fontFamily: 'SpaceGrotesk_700Bold',
                          }}
                        >
                          {item.name}
                        </Text>
                        <PriceBadge
                          currentPrice={item.unitPrice}
                          previousPrice={item.previousPrice}
                        />
                      </View>

                      <Text
                        style={{
                          color: '#64748B',
                          fontSize: 12,
                          fontFamily: 'SpaceGrotesk_500Medium',
                        }}
                      >
                        {item.quantity} {item.unit} × {formatCurrencyBRL(item.unitPrice)}
                        {item.category ? ` • ${item.category}` : ''}
                      </Text>
                    </View>

                    <Text
                      style={{
                        color: '#0F172A',
                        fontSize: 17,
                        fontFamily: 'SpaceGrotesk_700Bold',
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
                paddingHorizontal: 20,
                paddingVertical: 14,
              }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleCloneToCurrent(selectedPurchase)}
                style={{
                  backgroundColor: '#059669',
                  paddingVertical: 15,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Copy size={18} color="#FFFFFF" />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 16,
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
