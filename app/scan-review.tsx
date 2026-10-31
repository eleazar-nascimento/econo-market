import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  CheckCircle2,
  Trash2,
  Store,
  Calendar,
} from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useShoppingStore } from '../src/store/shoppingStore';
import { ScannedInvoiceResult, ScannedInvoiceItem } from '../src/services/nfceParser';
import { PriceBadge } from '../src/components/PriceBadge';
import { formatCurrencyBRL } from '../src/services/pricingService';
import { triggerSuccessHaptic } from '../src/utils/haptics';

export default function ScanReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ data?: string }>();
  const { importScannedInvoice } = useShoppingStore();

  const initialData: ScannedInvoiceResult = params.data
    ? JSON.parse(params.data)
    : {
        storeName: 'Supermercado Local',
        date: new Date().toISOString().split('T')[0],
        totalAmount: 0,
        origin: 'qr_nfce',
        items: [],
      };

  const [items, setItems] = useState<ScannedInvoiceItem[]>(initialData.items);
  const [storeName] = useState(initialData.storeName);
  const [date] = useState(initialData.date);

  const calculatedTotal = items.reduce((acc, i) => acc + i.totalPrice, 0);

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleConfirmAndSave = () => {
    triggerSuccessHaptic();
    importScannedInvoice({
      ...initialData,
      items,
      totalAmount: calculatedTotal,
    });

    Alert.alert(
      'Compra Registrada com Sucesso! 🎉',
      `${items.length} produtos foram adicionados e o seu comparativo de preços já foi recalculado.`,
      [
        {
          text: 'Ver Minha Lista',
          onPress: () => router.replace('/(tabs)'),
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top', 'left', 'right']}>
      {/* Barra Superior */}
      <View className="px-5 pt-3 pb-3.5 flex-row items-center justify-between border-b border-slate-200 bg-white shadow-2xs">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-xl bg-slate-100 items-center justify-center border border-slate-200"
        >
          <ArrowLeft size={20} color="#0F172A" />
        </TouchableOpacity>

        <Text className="text-slate-900 text-title-3 font-bold">
          Conferência da Nota
        </Text>

        <View className="w-10" />
      </View>

      <ScrollView
        className="flex-1 px-5 pt-4"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {/* Cartão de Resumo do Cupom */}
        <View className="bg-white border border-slate-200 rounded-2xl p-4 mb-4 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <Store size={18} color="#059669" />
              <Text className="text-slate-900 text-headline font-bold ml-2">
                {storeName}
              </Text>
            </View>
            <View className="flex-row items-center bg-slate-100 px-2.5 py-1 rounded-full">
              <Calendar size={13} color="#64748B" />
              <Text className="text-slate-600 text-caption font-semibold ml-1.5">
                {date}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between pt-2.5 border-t border-slate-100 mt-2">
            <Text className="text-slate-500 text-body font-medium">Total da Nota:</Text>
            <Text className="text-brand-600 text-title-1 font-bold">
              {formatCurrencyBRL(calculatedTotal)}
            </Text>
          </View>

          <View className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mt-3 flex-row items-center">
            <CheckCircle2 size={16} color="#059669" />
            <Text className="text-emerald-800 text-caption font-semibold ml-2 flex-1">
              {items.length} itens detectados e prontos para alimentar a base de preços do mês!
            </Text>
          </View>
        </View>

        <Text className="text-slate-900 text-headline font-bold mb-3">
          Produtos Encontrados na Nota ({items.length})
        </Text>

        {/* Lista de Itens Encontrados */}
        <View className="gap-2.5">
          {items.map((item) => (
            <View
              key={item.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex-row items-center justify-between shadow-2xs"
            >
              <View className="flex-1 mr-3">
                <View className="flex-row items-center flex-wrap mb-1">
                  <Text className="text-slate-900 text-body font-bold mr-2">
                    {item.name}
                  </Text>
                  <PriceBadge
                    currentPrice={item.unitPrice}
                    previousPrice={item.previousPrice}
                  />
                </View>

                <Text className="text-slate-500 text-caption font-medium">
                  {item.quantity} {item.unit} × {formatCurrencyBRL(item.unitPrice)}
                  {item.previousPrice && (
                    <Text className="text-slate-400">
                      {' '}
                      (era {formatCurrencyBRL(item.previousPrice)})
                    </Text>
                  )}
                </Text>
              </View>

              <View className="items-end">
                <Text className="text-slate-900 text-headline font-bold">
                  {formatCurrencyBRL(item.totalPrice)}
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemoveItem(item.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  className="mt-1"
                >
                  <Trash2 size={16} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Barra Fixa Inferior de Confirmação */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-5 py-3.5 shadow-lg">
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleConfirmAndSave}
          className="bg-brand-600 py-4 rounded-xl items-center justify-center flex-row shadow-sm"
        >
          <CheckCircle2 size={20} color="#FFFFFF" />
          <Text className="text-white text-headline font-bold ml-2">
            Salvar Compra e Atualizar Preços
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
