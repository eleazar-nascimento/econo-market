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
  Plus,
  Copy,
  ShoppingCart,
  QrCode,
  CheckCircle2,
  X,
  Calendar,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useShoppingStore } from '../../src/store/shoppingStore';
import { ShoppingListItemCard } from '../../src/components/ShoppingListItemCard';
import { MonthComparisonBanner } from '../../src/components/MonthComparisonBanner';
import { formatCurrencyBRL } from '../../src/services/pricingService';
import {
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '../../src/utils/haptics';

export default function ShoppingListScreen() {
  const router = useRouter();
  const {
    items,
    months,
    selectedMonthId,
    setSelectedMonthId,
    previousMonth,
    previousMonthTotal,
    purchases,
    toggleCheck,
    removeItem,
    addItem,
    clonePreviousMonthList,
    cloneSpecificMonthList,
    getCurrentTotal,
    getCheckedTotal,
    getCheckedCount,
  } = useShoppingStore();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('UN');

  const isCurrentActiveMonth = selectedMonthId === '2026-11';
  const selectedMonthObj =
    months.find((m) => m.id === selectedMonthId) || months[0];

  const pastMonthPurchase = purchases.find(
    (p) => p.monthId === selectedMonthId
  );

  const { checked, total } = getCheckedCount();
  const currentTotal = getCurrentTotal();
  const checkedTotal = getCheckedTotal();
  const pendingItems = items.filter((i) => !i.isChecked);
  const checkedItems = items.filter((i) => i.isChecked);

  const handleAddNewItem = () => {
    if (!newItemName.trim()) return;
    const price = parseFloat(newItemPrice.replace(',', '.')) || 0;
    const qty = parseFloat(newItemQty.replace(',', '.')) || 1;

    addItem({
      name: newItemName.trim(),
      quantity: qty,
      unit: newItemUnit,
      price,
      previousPrice: undefined,
      category: 'Geral',
    });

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
      `Os itens do mês selecionado foram carregados para a sua lista de Novembro / 2026 com os últimos preços conhecidos.`
    );
  };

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
          paddingBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
        }}
      >
        <View>
          <Text
            style={{
              color: '#047857',
              fontSize: 12,
              fontFamily: 'SpaceGrotesk_700Bold',
              textTransform: 'uppercase',
              letterSpacing: 0.8,
            }}
          >
            {isCurrentActiveMonth ? 'Lista Ativa' : 'Arquivo Histórico'}
          </Text>
          <Text
            style={{
              color: '#0F172A',
              fontSize: 22,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}
          >
            {selectedMonthObj.label}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {isCurrentActiveMonth ? (
            <>
              <TouchableOpacity
                testID="btn-repeat-month"
                activeOpacity={0.7}
                onPress={clonePreviousMonthList}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#F1F5F9',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                }}
              >
                <Copy size={15} color="#475569" />
                <Text
                  style={{
                    color: '#334155',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 6,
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
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#059669',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Plus size={22} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleCloneMonth(selectedMonthId)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#059669',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 12,
              }}
            >
              <Copy size={15} color="#FFFFFF" />
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 6,
                }}
              >
                Clonar para Mês Atual
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Carrossel de Navegação de Meses */}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 20,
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
            const isCurrent = m.id === '2026-11';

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
                      width: 8,
                      height: 8,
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
        style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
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
                      fontSize: 15,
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
                    height: '100%',
                    backgroundColor: '#059669',
                    borderRadius: 999,
                    width: `${total > 0 ? (checked / total) * 100 : 0}%`,
                  }}
                />
              </View>
            </View>

            {/* Itens Pendentes (A Comprar) */}
            <View style={{ marginBottom: 24 }}>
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
                    fontSize: 17,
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
                    padding: 24,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircle2 size={36} color="#059669" />
                  <Text
                    style={{
                      color: '#0F172A',
                      fontSize: 16,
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
                      maxWidth: 280,
                    }}
                  >
                    Você conferiu toda a lista. No caixa, basta escanear a nota
                    fiscal para registrar os preços finais.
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
                    fontSize: 17,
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
                  marginBottom: 8,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Calendar size={18} color="#059669" />
                  <Text
                    style={{
                      color: '#0F172A',
                      fontSize: 17,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginLeft: 8,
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
                      fontSize: 12,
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
                  fontSize: 15,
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
                  marginTop: 14,
                  backgroundColor: '#059669',
                  paddingVertical: 12,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Copy size={16} color="#FFFFFF" />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 14,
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
                fontSize: 17,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginBottom: 12,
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
                    padding: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text
                      style={{
                        color: '#0F172A',
                        fontSize: 16,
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
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Bar */}
      {isCurrentActiveMonth && (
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
              Subtotal no Carrinho
            </Text>
            <Text
              style={{
                color: '#0F172A',
                fontSize: 22,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              {formatCurrencyBRL(checkedTotal)}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/(tabs)/scanner')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#059669',
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderRadius: 12,
            }}
          >
            <QrCode size={18} color="#FFFFFF" />
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
              }}
            >
              Escanear Nota
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Modal para Adicionar Produto */}
      <Modal visible={isAddModalOpen} transparent animationType="slide">
        <View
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
              padding: 24,
              borderTopWidth: 1,
              borderTopColor: '#E2E8F0',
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
              <Text
                style={{
                  color: '#0F172A',
                  fontSize: 19,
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
                fontSize: 14,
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
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: '#0F172A',
                fontSize: 15,
                fontFamily: 'SpaceGrotesk_500Medium',
                marginBottom: 16,
              }}
            />

            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: '#334155',
                    fontSize: 14,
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
                    paddingHorizontal: 16,
                    paddingVertical: 12,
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
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_600SemiBold',
                    marginBottom: 6,
                  }}
                >
                  Unidade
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
                    paddingHorizontal: 16,
                    paddingVertical: 12,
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
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_600SemiBold',
                    marginBottom: 6,
                  }}
                >
                  Preço Estimado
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
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    color: '#0F172A',
                    fontSize: 15,
                    fontFamily: 'SpaceGrotesk_500Medium',
                  }}
                />
              </View>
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
                  fontSize: 16,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                Adicionar à Lista
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
