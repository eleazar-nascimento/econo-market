import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Plus,
  Copy,
  ShoppingCart,
  QrCode,
  CheckCircle2,
  X,
  Sparkles,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useShoppingStore } from '../../src/store/shoppingStore';
import { ShoppingListItemCard } from '../../src/components/ShoppingListItemCard';
import { MonthComparisonBanner } from '../../src/components/MonthComparisonBanner';
import { formatCurrencyBRL } from '../../src/services/pricingService';

export default function ShoppingListScreen() {
  const router = useRouter();
  const {
    items,
    activeMonth,
    previousMonth,
    previousMonthTotal,
    toggleCheck,
    removeItem,
    addItem,
    clonePreviousMonthList,
    getCurrentTotal,
    getCheckedTotal,
    getCheckedCount,
  } = useShoppingStore();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('UN');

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

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top', 'left', 'right']}>
      {/* Cabeçalho Fresh Market */}
      <View className="px-5 pt-3 pb-3.5 flex-row items-center justify-between border-b border-slate-200 bg-white shadow-2xs">
        <View>
          <Text className="text-emerald-700 text-caption font-bold uppercase tracking-wider">
            Compras do Mês
          </Text>
          <Text className="text-slate-900 text-title-2 font-bold">
            {activeMonth}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={clonePreviousMonthList}
            className="flex-row items-center bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl"
          >
            <Copy size={15} color="#475569" />
            <Text className="text-slate-700 text-caption font-bold ml-1.5">
              Repetir Mês
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsAddModalOpen(true)}
            className="w-10 h-10 rounded-xl bg-brand-600 items-center justify-center shadow-sm"
          >
            <Plus size={22} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-4"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Banner Comparativo do Carrinho */}
        <MonthComparisonBanner
          currentTotal={currentTotal}
          previousTotal={previousMonthTotal}
          currentMonthName="Total Previsto"
          previousMonthName={previousMonth}
        />

        {/* Barra de Progresso no Supermercado */}
        <View className="bg-white border border-slate-200 rounded-2xl p-3.5 mb-4 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <ShoppingCart size={16} color="#059669" />
              <Text className="text-slate-800 text-callout font-semibold ml-2">
                Itens no Carrinho
              </Text>
            </View>
            <Text className="text-emerald-700 text-caption font-bold">
              {checked} de {total} ({total > 0 ? Math.round((checked / total) * 100) : 0}%)
            </Text>
          </View>
          <View className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <View
              className="h-full bg-brand-600 rounded-full transition-all"
              style={{ width: `${total > 0 ? (checked / total) * 100 : 0}%` }}
            />
          </View>
        </View>

        {/* Itens Pendentes (A Comprar) */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-2.5">
            <Text className="text-slate-900 text-headline font-bold">
              A Comprar ({pendingItems.length})
            </Text>
          </View>

          {pendingItems.length === 0 ? (
            <View className="bg-emerald-50/60 border border-dashed border-emerald-200 rounded-2xl p-6 items-center justify-center">
              <CheckCircle2 size={36} color="#059669" />
              <Text className="text-slate-900 text-body font-bold mt-2">
                Tudo no carrinho!
              </Text>
              <Text className="text-slate-600 text-caption mt-1 text-center max-w-xs">
                Você conferiu toda a lista. No caixa, basta escanear a nota fiscal para registrar os preços finais.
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
          <View className="mb-4">
            <Text className="text-slate-500 text-headline font-bold mb-2.5">
              No Carrinho ({checkedItems.length}) — {formatCurrencyBRL(checkedTotal)}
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
      </ScrollView>

      {/* Sticky Bottom Bar - Polegar com Totalizador e Scanner */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-5 py-3.5 flex-row items-center justify-between shadow-lg">
        <View>
          <Text className="text-slate-500 text-caption uppercase font-semibold">
            Subtotal no Carrinho
          </Text>
          <Text className="text-slate-900 text-title-2 font-bold">
            {formatCurrencyBRL(checkedTotal)}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/scanner')}
          className="flex-row items-center bg-brand-600 px-4 py-3 rounded-xl shadow-sm"
        >
          <QrCode size={18} color="#FFFFFF" />
          <Text className="text-white font-bold text-callout ml-2">
            Escanear Nota
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modal para Adicionar Produto */}
      <Modal visible={isAddModalOpen} transparent animationType="slide">
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-white rounded-t-3xl p-6 shadow-xl border-t border-slate-200">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-slate-900 text-title-3 font-bold">
                Novo Produto na Lista
              </Text>
              <TouchableOpacity onPress={() => setIsAddModalOpen(false)}>
                <X size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text className="text-slate-700 text-callout mb-1.5 font-semibold">
              Nome do Item
            </Text>
            <TextInput
              value={newItemName}
              onChangeText={setNewItemName}
              placeholder="Ex: Leite Desnatado 1L"
              placeholderTextColor="#94A3B8"
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-body mb-4"
            />

            <View className="flex-row gap-3 mb-6">
              <View className="flex-1">
                <Text className="text-slate-700 text-callout mb-1.5 font-semibold">
                  Quantidade
                </Text>
                <TextInput
                  value={newItemQty}
                  onChangeText={setNewItemQty}
                  keyboardType="numeric"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-body"
                />
              </View>

              <View className="flex-1">
                <Text className="text-slate-700 text-callout mb-1.5 font-semibold">
                  Unidade
                </Text>
                <TextInput
                  value={newItemUnit}
                  onChangeText={setNewItemUnit}
                  placeholder="UN, KG..."
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-body"
                />
              </View>

              <View className="flex-1">
                <Text className="text-slate-700 text-callout mb-1.5 font-semibold">
                  Preço Estimado
                </Text>
                <TextInput
                  value={newItemPrice}
                  onChangeText={setNewItemPrice}
                  keyboardType="numeric"
                  placeholder="0,00"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-body"
                />
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleAddNewItem}
              className="bg-brand-600 py-3.5 rounded-xl items-center justify-center shadow-sm"
            >
              <Text className="text-white text-headline font-bold">
                Adicionar à Lista
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
