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
    <SafeAreaView className="flex-1 bg-grayscale-800" edges={['top', 'left', 'right']}>
      {/* Cabeçalho */}
      <View className="px-5 pt-3 pb-3 flex-row items-center justify-between border-b border-grayscale-700">
        <View>
          <Text className="text-grayscale-400 text-caption font-medium uppercase tracking-wider">
            Compras do Mês
          </Text>
          <Text className="text-grayscale-100 text-title-2 font-bold">
            {activeMonth}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={clonePreviousMonthList}
            className="flex-row items-center bg-grayscale-700 border border-grayscale-600 px-3 py-2 rounded-xl"
          >
            <Copy size={15} color="#94A3B8" />
            <Text className="text-grayscale-300 text-caption font-semibold ml-1.5">
              Repetir Mês
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsAddModalOpen(true)}
            className="w-10 h-10 rounded-xl bg-primary items-center justify-center shadow-lg"
          >
            <Plus size={22} color="#080A0F" strokeWidth={2.5} />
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
        <View className="bg-grayscale-700 border border-grayscale-600 rounded-xl p-3 mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <ShoppingCart size={16} color="#10B981" />
              <Text className="text-grayscale-200 text-callout font-medium ml-2">
                Progresso no Carrinho
              </Text>
            </View>
            <Text className="text-primary text-caption font-bold">
              {checked} de {total} itens ({total > 0 ? Math.round((checked / total) * 100) : 0}%)
            </Text>
          </View>
          <View className="w-full h-2 bg-grayscale-800 rounded-full overflow-hidden">
            <View
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${total > 0 ? (checked / total) * 100 : 0}%` }}
            />
          </View>
        </View>

        {/* Itens Pendentes (A pegar) */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-2.5">
            <Text className="text-grayscale-300 text-headline font-semibold">
              A Comprar ({pendingItems.length})
            </Text>
          </View>

          {pendingItems.length === 0 ? (
            <View className="bg-grayscale-700/50 border border-dashed border-grayscale-600 rounded-xl p-6 items-center justify-center">
              <CheckCircle2 size={32} color="#10B981" />
              <Text className="text-grayscale-200 text-body font-semibold mt-2">
                Tudo no carrinho!
              </Text>
              <Text className="text-grayscale-400 text-caption mt-1 text-center">
                Você já conferiu todos os itens da lista ou pode escanear a nota fiscal para fechar a compra.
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
            <Text className="text-grayscale-400 text-headline font-semibold mb-2.5">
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

      {/* Sticky Bottom Bar - Resumo e Scanner */}
      <View className="absolute bottom-0 left-0 right-0 bg-grayscale-900/95 border-t border-grayscale-700 px-5 py-3.5 flex-row items-center justify-between shadow-2xl">
        <View>
          <Text className="text-grayscale-400 text-caption uppercase font-medium">
            Subtotal no Carrinho
          </Text>
          <Text className="text-grayscale-100 text-title-2 font-bold">
            {formatCurrencyBRL(checkedTotal)}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/scanner')}
          className="flex-row items-center bg-primary px-4 py-3 rounded-xl shadow-lg"
        >
          <QrCode size={18} color="#080A0F" />
          <Text className="text-grayscale-900 font-bold text-callout ml-2">
            Escanear Nota
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modal Rápido para Adicionar Item */}
      <Modal visible={isAddModalOpen} transparent animationType="slide">
        <View className="flex-1 bg-black/70 justify-end">
          <View className="bg-grayscale-800 border-t border-grayscale-600 rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-grayscale-100 text-title-3 font-bold">
                Novo Produto na Lista
              </Text>
              <TouchableOpacity onPress={() => setIsAddModalOpen(false)}>
                <X size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text className="text-grayscale-300 text-callout mb-1 font-medium">
              Nome do Item
            </Text>
            <TextInput
              value={newItemName}
              onChangeText={setNewItemName}
              placeholder="Ex: Café em Pó 500g"
              placeholderTextColor="#64748B"
              className="bg-grayscale-700 border border-grayscale-600 rounded-xl px-4 py-3 text-grayscale-100 text-body mb-4"
            />

            <View className="flex-row gap-3 mb-6">
              <View className="flex-1">
                <Text className="text-grayscale-300 text-callout mb-1 font-medium">
                  Quantidade
                </Text>
                <TextInput
                  value={newItemQty}
                  onChangeText={setNewItemQty}
                  keyboardType="numeric"
                  className="bg-grayscale-700 border border-grayscale-600 rounded-xl px-4 py-3 text-grayscale-100 text-body"
                />
              </View>

              <View className="flex-1">
                <Text className="text-grayscale-300 text-callout mb-1 font-medium">
                  Unidade
                </Text>
                <TextInput
                  value={newItemUnit}
                  onChangeText={setNewItemUnit}
                  placeholder="UN, KG..."
                  placeholderTextColor="#64748B"
                  className="bg-grayscale-700 border border-grayscale-600 rounded-xl px-4 py-3 text-grayscale-100 text-body"
                />
              </View>

              <View className="flex-1">
                <Text className="text-grayscale-300 text-callout mb-1 font-medium">
                  Preço Estimado
                </Text>
                <TextInput
                  value={newItemPrice}
                  onChangeText={setNewItemPrice}
                  keyboardType="numeric"
                  placeholder="0,00"
                  placeholderTextColor="#64748B"
                  className="bg-grayscale-700 border border-grayscale-600 rounded-xl px-4 py-3 text-grayscale-100 text-body"
                />
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleAddNewItem}
              className="bg-primary py-3.5 rounded-xl items-center justify-center shadow-lg"
            >
              <Text className="text-grayscale-900 text-headline font-bold">
                Adicionar à Lista
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

