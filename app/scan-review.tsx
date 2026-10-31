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
  DollarSign,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useShoppingStore } from '../src/store/shoppingStore';
import { ScannedInvoiceResult, ScannedInvoiceItem } from '../src/services/nfceParser';
import { PriceBadge } from '../src/components/PriceBadge';
import { formatCurrencyBRL } from '../src/services/pricingService';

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
    importScannedInvoice({
      ...initialData,
      items,
      totalAmount: calculatedTotal,
    });

    Alert.alert(
      'Compra Registrada!',
      `${items.length} produtos adicionados ao seu histórico e comparativo de preços atualizado com sucesso.`,
      [
        {
          text: 'Ver Minha Lista',
          onPress: () => router.replace('/(tabs)'),
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-grayscale-800" edges={['top', 'left', 'right']}>
      {/* Barra Superior */}
      <View className="px-5 pt-3 pb-3 flex-row items-center justify-between border-b border-grayscale-700">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-xl bg-grayscale-700 items-center justify-center border border-grayscale-600"
        >
          <ArrowLeft size={20} color="#CBD5E1" />
        </TouchableOpacity>

        <Text className="text-grayscale-100 text-title-3 font-bold">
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
        <View className="bg-grayscale-700 border border-grayscale-600 rounded-2xl p-4 mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <Store size={18} color="#10B981" />
              <Text className="text-grayscale-100 text-headline font-bold ml-2">
                {storeName}
              </Text>
            </View>
            <View className="flex-row items-center bg-grayscale-800 px-2.5 py-1 rounded-full">
              <Calendar size={13} color="#94A3B8" />
              <Text className="text-grayscale-300 text-caption font-medium ml-1.5">
                {date}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between pt-2 border-t border-grayscale-600 mt-2">
            <Text className="text-grayscale-400 text-body">Total do Cupom:</Text>
            <Text className="text-primary text-title-1 font-bold">
              {formatCurrencyBRL(calculatedTotal)}
            </Text>
          </View>

          <View className="bg-primary/10 border border-primary/20 rounded-xl p-2.5 mt-3 flex-row items-center">
            <CheckCircle2 size={16} color="#10B981" />
            <Text className="text-primary text-caption font-medium ml-2 flex-1">
              {items.length} itens detectados e prontos para alimentar a base de preços do mês!
            </Text>
          </View>
        </View>

        <Text className="text-grayscale-300 text-headline font-semibold mb-3">
          Produtos Encontrados na Nota ({items.length})
        </Text>

        {/* Lista de Itens Encontrados com Comparativo */}
        <View className="gap-2.5">
          {items.map((item) => (
            <View
              key={item.id}
              className="bg-grayscale-700 border border-grayscale-600 rounded-xl p-3.5 flex-row items-center justify-between"
            >
              <View className="flex-1 mr-3">
                <View className="flex-row items-center flex-wrap mb-1">
                  <Text className="text-grayscale-100 text-body font-semibold mr-2">
                    {item.name}
                  </Text>
                  <PriceBadge
                    currentPrice={item.unitPrice}
                    previousPrice={item.previousPrice}
                  />
                </View>

                <Text className="text-grayscale-400 text-caption">
                  {item.quantity} {item.unit} × {formatCurrencyBRL(item.unitPrice)}
                  {item.previousPrice && (
                    <Text className="text-grayscale-500">
                      {' '}
                      (era {formatCurrencyBRL(item.previousPrice)})
                    </Text>
                  )}
                </Text>
              </View>

              <View className="items-end">
                <Text className="text-grayscale-100 text-headline font-bold">
                  {formatCurrencyBRL(item.totalPrice)}
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemoveItem(item.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  className="mt-1"
                >
                  <Trash2 size={15} color="#64748B" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Barra Fixa Inferior de Confirmação */}
      <View className="absolute bottom-0 left-0 right-0 bg-grayscale-900 border-t border-grayscale-700 px-5 py-3.5">
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleConfirmAndSave}
          className="bg-primary py-4 rounded-xl items-center justify-center flex-row shadow-lg"
        >
          <CheckCircle2 size={20} color="#080A0F" />
          <Text className="text-grayscale-900 text-headline font-bold ml-2">
            Salvar Compra e Atualizar Preços
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

