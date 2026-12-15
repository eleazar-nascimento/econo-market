import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Plus,
  Copy,
  ShoppingCart,
  QrCode,
  CheckCircle2,
  X,
  Calendar,
  RotateCcw,
  Trash2,
  Database,
  TrendingDown,
  Sparkles,
  MapPin,
  ChevronRight,
} from 'lucide-react-native';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useShoppingStore } from '../../src/store/shoppingStore';
import { ShoppingListItemCard } from '../../src/components/ShoppingListItemCard';
import { MonthComparisonBanner } from '../../src/components/MonthComparisonBanner';
import {
  AnimatedCurrency,
  AnimatedProgressBar,
  ScreenTransition,
} from '../../src/components/motion/MotionPrimitives';
import { BoardLoadingSkeleton } from '../../src/components/motion/BoardLoadingSkeleton';
import { formatCurrencyBRL } from '../../src/services/pricingService';
import {
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '../../src/utils/haptics';

export default function ShoppingListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ animateBoard?: string }>();
  const {
    items,
    months,
    selectedMonthId,
    setSelectedMonthId,
    previousMonth,
    previousMonthTotal,
    purchases,
    isDemoData,
    toggleCheck,
    removeItem,
    addItem,
    clearChecked,
    clonePreviousMonthList,
    cloneSpecificMonthList,
    resetAllData,
    restoreDemoData,
    getCurrentTotal,
    getCheckedTotal,
    getCheckedCount,
  } = useShoppingStore();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('UN');
  const [isHydratingBoard, setIsHydratingBoard] = useState(
    params.animateBoard === '1'
  );

  useEffect(() => {
    if (params.animateBoard === '1') {
      setIsHydratingBoard(true);
      const timer = setTimeout(() => {
        setIsHydratingBoard(false);
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [params.animateBoard]);

  const currentActiveMonthId =
    months.find((m) => m.status === 'active')?.id || months[0]?.id;
  const isCurrentActiveMonth = selectedMonthId === currentActiveMonthId;
  const selectedMonthObj =
    months.find((m) => m.id === selectedMonthId) || months[0];

  const pastMonthPurchase = purchases.find(
    (p) => p.monthId === selectedMonthId
  );

  const activeMonthPurchases = purchases.filter(
    (p) => p.monthId === currentActiveMonthId
  );
  const hasImportedInvoice = activeMonthPurchases.length > 0;

  const { checked, total } = getCheckedCount();
  const currentTotal = getCurrentTotal();
  const checkedTotal = getCheckedTotal();
  const pendingItems = items.filter((i) => !i.isChecked);
  const checkedItems = items.filter((i) => i.isChecked);

  // Considera concluída se já importou nota fiscal neste mês ou se todos os itens estão conferidos no carrinho
  const isAllChecked = items.length > 0 && pendingItems.length === 0;
  const isPurchaseCompleted = hasImportedInvoice || isAllChecked;

  const handleClearCartPrompt = () => {
    triggerSelectionHaptic();
    Alert.alert(
      'Iniciar Nova Lista?',
      'Deseja limpar os itens comprados da lista atual? O histórico financeiro e seus comprovantes continuarão salvos com segurança no app.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar Carrinho',
          style: 'destructive',
          onPress: () => {
            triggerSuccessHaptic();
            clearChecked();
          },
        },
      ]
    );
  };

  const handleViewSavings = () => {
    triggerSuccessHaptic();
    router.push('/(tabs)/comparison');
  };

  const handleScanAtCheckout = () => {
    triggerSelectionHaptic();
    router.push('/(tabs)/scanner');
  };

  const handleAddNewItem = () => {
    if (!newItemName.trim()) return;
    const price = parseFloat(newItemPrice.replace(',', '.')) || 0;
    const qty = parseFloat(newItemQty.replace(',', '.')) || 1;

    addItem({
      name: newItemName.trim(),
      quantity: qty,
      unit: newItemUnit.trim() || 'UN',
      price,
      previousPrice: undefined,
      category: 'Geral',
    });

    triggerSuccessHaptic();
    setNewItemName('');
    setNewItemPrice('');
    setNewItemQty('1');
    setIsAddModalOpen(false);
  };

  const handleCloneMonth = (monthId: string) => {
    triggerSuccessHaptic();
    cloneSpecificMonthList(monthId);
    Alert.alert(
      'Cesta Clonada!',
      'Os itens do mês selecionado foram carregados para a sua lista atual com os últimos preços conhecidos.'
    );
  };

  const handleConfirmReset = () => {
    triggerSuccessHaptic();
    resetAllData();
    setIsResetModalOpen(false);
  };

  const handleConfirmRestoreDemo = () => {
    triggerSuccessHaptic();
    restoreDemoData();
    setIsResetModalOpen(false);
    setIsHydratingBoard(true);
    setTimeout(() => setIsHydratingBoard(false), 520);
  };

  const handleReplayOnboarding = () => {
    triggerSelectionHaptic();
    setIsResetModalOpen(false);
    router.push('/onboarding' as Href);
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      edges={['top', 'left', 'right']}
    >
      {/* Cabeçalho Responsivo */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
        }}
      >
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#047857',
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_700Bold',
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            {isCurrentActiveMonth ? 'Lista Ativa' : 'Arquivo Histórico'}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={{
              color: '#0F172A',
              fontSize: 20,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}
          >
            {selectedMonthObj.label}
          </Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
          }}
        >
          {/* Botão Limpar Base / Gerenciar Dados de Teste */}
          <TouchableOpacity
            testID="btn-reset-db"
            activeOpacity={0.7}
            onPress={() => setIsResetModalOpen(true)}
            style={{
              height: 38,
              paddingHorizontal: 10,
              borderRadius: 10,
              backgroundColor: isDemoData ? '#FEF2F2' : '#ECFDF5',
              borderWidth: 1,
              borderColor: isDemoData ? '#FECACA' : '#A7F3D0',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isDemoData ? (
              <Trash2 size={14} color="#DC2626" />
            ) : (
              <RotateCcw size={14} color="#059669" />
            )}
            <Text
              style={{
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 4,
                color: isDemoData ? '#B91C1C' : '#047857',
              }}
            >
              {isDemoData ? 'Zerar' : 'Demo'}
            </Text>
          </TouchableOpacity>

          {isCurrentActiveMonth ? (
            <>
              <TouchableOpacity
                testID="btn-repeat-month"
                activeOpacity={0.7}
                onPress={clonePreviousMonthList}
                style={{
                  height: 38,
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#F1F5F9',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  paddingHorizontal: 10,
                  borderRadius: 10,
                }}
              >
                <Copy size={14} color="#475569" />
                <Text
                  style={{
                    color: '#334155',
                    fontSize: 11,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 5,
                  }}
                >
                  Repetir Mês
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-open-add-modal"
                activeOpacity={0.8}
                onPress={() => setIsAddModalOpen(true)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  backgroundColor: '#059669',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Plus size={20} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleCloneMonth(selectedMonthId)}
              style={{
                height: 38,
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#059669',
                paddingHorizontal: 12,
                borderRadius: 10,
              }}
            >
              <Copy size={14} color="#FFFFFF" />
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 5,
                }}
              >
                Clonar Cesta
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Carrossel de Navegação de Meses */}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderBottomColor: '#F1F5F9',
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {months.map((m) => {
            const isSelected = m.id === selectedMonthId;
            const isCurrent = m.id === currentActiveMonthId;

            return (
              <TouchableOpacity
                key={m.id}
                onPress={() => {
                  triggerSelectionHaptic();
                  setSelectedMonthId(m.id);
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
                {isCurrent && (
                  <View
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 4,
                      marginRight: 6,
                      backgroundColor: isSelected ? '#FFFFFF' : '#10B981',
                    }}
                  />
                )}
                <Text
                  style={{
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    color: isSelected ? '#FFFFFF' : '#334155',
                  }}
                >
                  {m.shortLabel} {isCurrent ? '(Atual)' : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 16, paddingTop: 14 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {isHydratingBoard ? (
          <BoardLoadingSkeleton message="Carregando seu painel de economia..." />
        ) : (
        <ScreenTransition transitionKey={selectedMonthId}>
        {isCurrentActiveMonth ? (
          /* ================= VISÃO DO MÊS ATIVO (NOVEMBRO) ================= */
          <View>
            <MonthComparisonBanner
              currentTotal={currentTotal}
              previousTotal={previousMonthTotal}
              currentMonthName="Total Previsto"
              previousMonthName={previousMonth}
            />

            {/* Barra de Progresso no Supermercado */}
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                borderRadius: 16,
                padding: 14,
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 8,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <ShoppingCart size={16} color="#059669" />
                  <Text
                    style={{
                      color: '#1E293B',
                      fontSize: 14,
                      fontFamily: 'SpaceGrotesk_600SemiBold',
                      marginLeft: 8,
                    }}
                  >
                    Itens no Carrinho
                  </Text>
                </View>
                <Text
                  style={{
                    color: '#047857',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_700Bold',
                  }}
                >
                  {checked} de {total} (
                  {total > 0 ? Math.round((checked / total) * 100) : 0}%)
                </Text>
              </View>
              <AnimatedProgressBar
                progress={total > 0 ? (checked / total) * 100 : 0}
              />
            </View>

            {/* Botão Direto para o Radar de Supermercados ("Waze dos Supermercados") */}
            {items.length > 0 && (
              <TouchableOpacity
                testID="btn-open-basket-radar"
                activeOpacity={0.82}
                onPress={() => {
                  triggerSelectionHaptic();
                  router.push('/basket-radar' as Href);
                }}
                style={{
                  backgroundColor: '#ECFDF5',
                  borderWidth: 1,
                  borderColor: '#A7F3D0',
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  marginBottom: 16,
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
                    marginRight: 8,
                  }}
                >
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 11,
                      backgroundColor: '#059669',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 10,
                    }}
                  >
                    <MapPin size={17} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: '#065F46',
                        fontSize: 13,
                        fontFamily: 'SpaceGrotesk_700Bold',
                      }}
                    >
                      Onde minha lista sai mais barata hoje?
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: '#047857',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_500Medium',
                        marginTop: 1,
                      }}
                    >
                      Simular cesta nos supermercados da região
                    </Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#059669" />
              </TouchableOpacity>
            )}

            {items.length === 0 ? (
              /* Estado Vazio quando a Base foi Zerada */
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  borderRadius: 20,
                  padding: 24,
                  alignItems: 'center',
                  marginBottom: 20,
                }}
              >
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: '#ECFDF5',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Database size={26} color="#059669" />
                </View>
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 17,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    textAlign: 'center',
                  }}
                >
                  Base Limpa — Comece do Zero!
                </Text>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_400Regular',
                    textAlign: 'center',
                    marginTop: 6,
                    lineHeight: 19,
                  }}
                >
                  Sua lista está vazia para testes. Adicione seu primeiro produto
                  manualmente ou escaneie uma nota fiscal.
                </Text>

                <View style={{ width: '100%', gap: 10, marginTop: 18 }}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setIsAddModalOpen(true)}
                    style={{
                      backgroundColor: '#059669',
                      paddingVertical: 13,
                      borderRadius: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Plus size={18} color="#FFFFFF" />
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontSize: 14,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginLeft: 8,
                      }}
                    >
                      Adicionar Primeiro Produto
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => router.push('/(tabs)/scanner')}
                    style={{
                      backgroundColor: '#F1F5F9',
                      borderWidth: 1,
                      borderColor: '#E2E8F0',
                      paddingVertical: 12,
                      borderRadius: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <QrCode size={16} color="#0F172A" />
                    <Text
                      style={{
                        color: '#0F172A',
                        fontSize: 13,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginLeft: 8,
                      }}
                    >
                      Escanear Nota Fiscal
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                {/* Itens Pendentes (A Comprar) */}
                <View style={{ marginBottom: 20 }}>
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
                      A Comprar ({pendingItems.length})
                    </Text>
                  </View>

                  {pendingItems.length === 0 ? (
                    <View
                      style={{
                        backgroundColor: '#ECFDF5',
                        borderWidth: 1,
                        borderStyle: 'dashed',
                        borderColor: '#A7F3D0',
                        borderRadius: 16,
                        padding: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CheckCircle2 size={32} color="#059669" />
                      <Text
                        style={{
                          color: '#0F172A',
                          fontSize: 15,
                          fontFamily: 'SpaceGrotesk_700Bold',
                          marginTop: 8,
                        }}
                      >
                        Tudo no carrinho!
                      </Text>
                      <Text
                        style={{
                          color: '#475569',
                          fontSize: 12,
                          fontFamily: 'SpaceGrotesk_400Regular',
                          marginTop: 4,
                          textAlign: 'center',
                        }}
                      >
                        Você conferiu toda a lista. No caixa, basta escanear a
                        nota fiscal para registrar os preços finais.
                      </Text>
                    </View>
                  ) : (
                    pendingItems.map((item) => (
                      <ShoppingListItemCard
                        key={item.id}
                        item={item}
                        onToggleCheck={toggleCheck}
                        onDelete={removeItem}
                      />
                    ))
                  )}
                </View>

                {/* Itens Já Marcados (No Carrinho) */}
                {checkedItems.length > 0 && (
                  <View style={{ marginBottom: 16 }}>
                    <Text
                      style={{
                        color: '#64748B',
                        fontSize: 15,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginBottom: 10,
                      }}
                    >
                      No Carrinho ({checkedItems.length}) —{' '}
                      {formatCurrencyBRL(checkedTotal)}
                    </Text>

                    {checkedItems.map((item) => (
                      <ShoppingListItemCard
                        key={item.id}
                        item={item}
                        onToggleCheck={toggleCheck}
                        onDelete={removeItem}
                      />
                    ))}
                  </View>
                )}
              </>
            )}
          </View>
        ) : (
          /* ================= VISÃO DE MÊS HISTÓRICO ARQUIVADO ================= */
          <View>
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#A7F3D0',
                borderRadius: 16,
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
                  marginBottom: 8,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flex: 1,
                  }}
                >
                  <Calendar size={17} color="#059669" />
                  <Text
                    numberOfLines={1}
                    style={{
                      color: '#0F172A',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginLeft: 8,
                      flex: 1,
                    }}
                  >
                    Compra de {selectedMonthObj.label}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: '#ECFDF5',
                    paddingHorizontal: 10,
                    paddingVertical: 2,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: '#D1FAE5',
                  }}
                >
                  <Text
                    style={{
                      color: '#047857',
                      fontSize: 11,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    Finalizada
                  </Text>
                </View>
              </View>

              <Text
                style={{
                  color: '#64748B',
                  fontSize: 14,
                  fontFamily: 'SpaceGrotesk_400Regular',
                }}
              >
                Valor total pago na época:{' '}
                <Text
                  style={{
                    color: '#0F172A',
                    fontFamily: 'SpaceGrotesk_700Bold',
                  }}
                >
                  {formatCurrencyBRL(selectedMonthObj.totalAmount)}
                </Text>
              </Text>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleCloneMonth(selectedMonthId)}
                style={{
                  marginTop: 12,
                  backgroundColor: '#059669',
                  paddingVertical: 12,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Copy size={15} color="#FFFFFF" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Usar estes{' '}
                  {pastMonthPurchase?.items.length ||
                    selectedMonthObj.itemsCount}{' '}
                  itens na lista atual
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              style={{
                color: '#0F172A',
                fontSize: 16,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginBottom: 10,
              }}
            >
              Produtos Registrados neste Mês
            </Text>

            <View style={{ gap: 10 }}>
              {pastMonthPurchase?.items.map((item) => (
                <View
                  key={item.id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    borderRadius: 16,
                    padding: 14,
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
                        fontSize: 15,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginBottom: 2,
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
                      {item.quantity} {item.unit} ×{' '}
                      {formatCurrencyBRL(item.unitPrice)}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={{
                      color: '#0F172A',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      flexShrink: 0,
                    }}
                  >
                    {formatCurrencyBRL(item.totalPrice)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
        </ScreenTransition>
        )}
      </ScrollView>

      {/* Sticky Bottom Bar Contextual */}
      {isCurrentActiveMonth && items.length > 0 && (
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
            paddingVertical: 10,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              numberOfLines={1}
              style={{
                color: isPurchaseCompleted ? '#047857' : '#64748B',
                fontSize: 10,
                fontFamily: 'SpaceGrotesk_700Bold',
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {isPurchaseCompleted
                ? hasImportedInvoice
                  ? 'Nota Registrada 🎉'
                  : 'Tudo no Carrinho 🎉'
                : `No Carrinho (${checked}/${total})`}
            </Text>
            <AnimatedCurrency
              value={
                hasImportedInvoice
                  ? activeMonthPurchases[0]?.total || checkedTotal
                  : checkedTotal
              }
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{
                color: '#0F172A',
                fontSize: 19,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            />
          </View>

          {isPurchaseCompleted ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {checkedItems.length > 0 && (
                <TouchableOpacity
                  testID="btn-clear-cart"
                  activeOpacity={0.7}
                  onPress={handleClearCartPrompt}
                  style={{
                    height: 40,
                    paddingHorizontal: 10,
                    borderRadius: 11,
                    backgroundColor: '#F1F5F9',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <RotateCcw size={13} color="#64748B" />
                  <Text
                    style={{
                      color: '#475569',
                      fontSize: 11,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginLeft: 4,
                    }}
                  >
                    Nova Lista
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                testID="btn-view-savings"
                activeOpacity={0.8}
                onPress={handleViewSavings}
                style={{
                  height: 40,
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#059669',
                  paddingHorizontal: 12,
                  borderRadius: 11,
                }}
              >
                <TrendingDown size={15} color="#FFFFFF" />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 6,
                  }}
                >
                  Ver Economia
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              testID="btn-scan-checkout"
              activeOpacity={0.8}
              onPress={handleScanAtCheckout}
              style={{
                height: 40,
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#059669',
                paddingHorizontal: 13,
                borderRadius: 11,
                flexShrink: 0,
              }}
            >
              <QrCode size={16} color="#FFFFFF" />
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 6,
                }}
              >
                No Caixa: Ler Nota
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Modal para Adicionar Produto (Responsivo para Telas Pequenas) */}
      <Modal visible={isAddModalOpen} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
              borderTopWidth: 1,
              borderTopColor: '#E2E8F0',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <Text
                style={{
                  color: '#0F172A',
                  fontSize: 18,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                Novo Produto na Lista
              </Text>
              <TouchableOpacity onPress={() => setIsAddModalOpen(false)}>
                <X size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                color: '#334155',
                fontSize: 13,
                fontFamily: 'SpaceGrotesk_600SemiBold',
                marginBottom: 6,
              }}
            >
              Nome do Item
            </Text>
            <TextInput
              value={newItemName}
              onChangeText={setNewItemName}
              placeholder="Ex: Leite Desnatado 1L"
              placeholderTextColor="#94A3B8"
              style={{
                backgroundColor: '#F8FAFC',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 11,
                color: '#0F172A',
                fontSize: 15,
                fontFamily: 'SpaceGrotesk_500Medium',
                marginBottom: 12,
              }}
            />

            {/* Linha 2: Quantidade + Unidade (2 colunas amplas) */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: '#334155',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_600SemiBold',
                    marginBottom: 6,
                  }}
                >
                  Quantidade
                </Text>
                <TextInput
                  value={newItemQty}
                  onChangeText={setNewItemQty}
                  keyboardType="numeric"
                  style={{
                    backgroundColor: '#F8FAFC',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 11,
                    color: '#0F172A',
                    fontSize: 15,
                    fontFamily: 'SpaceGrotesk_500Medium',
                  }}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: '#334155',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_600SemiBold',
                    marginBottom: 6,
                  }}
                >
                  Unidade (UN, KG, L)
                </Text>
                <TextInput
                  value={newItemUnit}
                  onChangeText={setNewItemUnit}
                  placeholder="UN, KG..."
                  placeholderTextColor="#94A3B8"
                  style={{
                    backgroundColor: '#F8FAFC',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 11,
                    color: '#0F172A',
                    fontSize: 15,
                    fontFamily: 'SpaceGrotesk_500Medium',
                  }}
                />
              </View>
            </View>

            {/* Linha 3: Preço Unitário em largura total */}
            <View style={{ marginBottom: 18 }}>
              <Text
                style={{
                  color: '#334155',
                  fontSize: 13,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                  marginBottom: 6,
                }}
              >
                Preço Unitário Estimado (R$)
              </Text>
              <TextInput
                value={newItemPrice}
                onChangeText={setNewItemPrice}
                keyboardType="numeric"
                placeholder="0,00"
                placeholderTextColor="#94A3B8"
                style={{
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 11,
                  color: '#0F172A',
                  fontSize: 15,
                  fontFamily: 'SpaceGrotesk_500Medium',
                }}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleAddNewItem}
              style={{
                backgroundColor: '#059669',
                paddingVertical: 14,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                Adicionar à Lista
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal para Limpar Base (Começar do Zero) ou Restaurar Dados Demo */}
      <Modal visible={isResetModalOpen} transparent animationType="fade">
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 380,
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 22,
              borderWidth: 1,
              borderColor: '#E2E8F0',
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
                <Database size={20} color="#059669" />
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 17,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Base de Dados & Testes
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsResetModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                color: '#475569',
                fontSize: 13,
                fontFamily: 'SpaceGrotesk_400Regular',
                lineHeight: 19,
                marginBottom: 18,
              }}
            >
              Você pode limpar todos os itens e comprovantes para testar o
              aplicativo do zero, ou restaurar a base demonstrativa de 6 meses a
              qualquer momento.
            </Text>

            <View style={{ gap: 10 }}>
              <TouchableOpacity
                testID="btn-confirm-reset-zero"
                activeOpacity={0.8}
                onPress={handleConfirmReset}
                style={{
                  backgroundColor: '#DC2626',
                  paddingVertical: 13,
                  paddingHorizontal: 14,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Trash2 size={16} color="#FFFFFF" />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Limpar Base (Começar do Zero)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-confirm-restore-demo"
                activeOpacity={0.8}
                onPress={handleConfirmRestoreDemo}
                style={{
                  backgroundColor: '#ECFDF5',
                  borderWidth: 1,
                  borderColor: '#A7F3D0',
                  paddingVertical: 13,
                  paddingHorizontal: 14,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <RotateCcw size={16} color="#059669" />
                <Text
                  style={{
                    color: '#047857',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Restaurar Dados Demo (6 Meses)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-replay-onboarding"
                activeOpacity={0.8}
                onPress={handleReplayOnboarding}
                style={{
                  backgroundColor: '#F1F5F9',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Sparkles size={15} color="#059669" />
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Ver Tour Inicial (Onboarding)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsResetModalOpen(false)}
                style={{
                  paddingVertical: 10,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_600SemiBold',
                  }}
                >
                  Cancelar
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
