import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Calendar,
  Receipt,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { formatCurrencyBRL } from '../../src/services/pricingService';

interface PurchaseHistoryEntry {
  id: string;
  storeName: string;
  date: string;
  month: string;
  total: number;
  itemsCount: number;
  origin: 'qr_nfce' | 'ocr_photo' | 'manual';
  savingsComparedToPrevious?: number;
}

const SAMPLE_HISTORY: PurchaseHistoryEntry[] = [
  {
    id: 'h-1',
    storeName: 'Supermercado Pão & Cia',
    date: '28/10/2026',
    month: 'Outubro / 2026',
    total: 312.40,
    itemsCount: 8,
    origin: 'qr_nfce',
    savingsComparedToPrevious: -24.80, // Economia vs setembro
  },
  {
    id: 'h-2',
    storeName: 'Carrefour Hiper',
    date: '27/09/2026',
    month: 'Setembro / 2026',
    total: 337.20,
    itemsCount: 11,
    origin: 'qr_nfce',
    savingsComparedToPrevious: 18.50, // Subiu vs agosto
  },
  {
    id: 'h-3',
    storeName: 'Atacadão Assaí',
    date: '29/08/2026',
    month: 'Agosto / 2026',
    total: 318.70,
    itemsCount: 14,
    origin: 'ocr_photo',
    savingsComparedToPrevious: -12.30,
  },
];

export default function HistoryScreen() {
  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top', 'left', 'right']}>
      {/* Cabeçalho */}
      <View className="px-5 pt-3 pb-3.5 border-b border-slate-200 bg-white">
        <Text className="text-emerald-700 text-caption font-bold uppercase tracking-wider">
          Registros Salvos
        </Text>
        <Text className="text-slate-900 text-title-2 font-bold">
          Histórico de Compras
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-5 pt-4"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Card de Resumo Anual / Trimestral */}
        <View className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 shadow-sm">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center">
              <Calendar size={18} color="#059669" />
              <Text className="text-slate-800 text-headline font-bold ml-2">
                Média Mensal
              </Text>
            </View>
            <View className="bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              <Text className="text-emerald-700 text-caption font-bold">
                Últimos 3 Meses
              </Text>
            </View>
          </View>

          <Text className="text-slate-900 text-large-title font-bold">
            {formatCurrencyBRL(322.76)}
          </Text>
          <Text className="text-slate-500 text-caption mt-1">
            Gasto médio mensal recorrente nos mesmos itens de cesta básica.
          </Text>
        </View>

        <Text className="text-slate-900 text-headline font-bold mb-3">
          Compras Anteriores
        </Text>

        <View className="gap-3">
          {SAMPLE_HISTORY.map((entry) => (
            <TouchableOpacity
              key={entry.id}
              activeOpacity={0.7}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex-row items-center justify-between shadow-2xs"
            >
              <View className="flex-row items-center flex-1 mr-3">
                <View className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 items-center justify-center mr-3">
                  <Receipt size={20} color="#059669" />
                </View>

                <View className="flex-1">
                  <Text className="text-slate-900 text-body font-bold">
                    {entry.storeName}
                  </Text>

                  <View className="flex-row items-center mt-0.5">
                    <Text className="text-slate-500 text-caption font-medium">
                      {entry.date} • {entry.itemsCount} produtos
                    </Text>
                  </View>

                  <View className="flex-row items-center mt-1">
                    <Text className="text-slate-400 text-caption">
                      Fonte: {entry.origin === 'qr_nfce' ? 'QR Code NFC-e' : 'Gemini Vision (Foto)'}
                    </Text>
                  </View>
                </View>
              </View>

              <View className="items-end">
                <Text className="text-slate-900 text-headline font-bold">
                  {formatCurrencyBRL(entry.total)}
                </Text>

                {entry.savingsComparedToPrevious && (
                  <View className="flex-row items-center mt-1">
                    {entry.savingsComparedToPrevious < 0 ? (
                      <TrendingDown size={13} color="#059669" />
                    ) : (
                      <TrendingUp size={13} color="#DC2626" />
                    )}
                    <Text
                      className={`text-caption font-bold ml-1 ${
                        entry.savingsComparedToPrevious < 0
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {entry.savingsComparedToPrevious < 0 ? 'Economizou' : '+Caro'}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
