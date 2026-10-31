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
import {
  ScannedInvoiceResult,
  ScannedInvoiceItem,
} from '../src/services/nfceParser';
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
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      edges={['top', 'left', 'right']}
    >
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
          onPress={() => router.back()}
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
          <ArrowLeft size={20} color="#0F172A" />
        </TouchableOpacity>

        <Text
          style={{
            color: '#0F172A',
            fontSize: 19,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}
        >
          Conferência da Nota
        </Text>

        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {/* Cartão de Resumo do Cupom */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: '#E2E8F0',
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
              <Store size={18} color="#059669" />
              <Text
                style={{
                  color: '#0F172A',
                  fontSize: 17,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 8,
                }}
              >
                {storeName}
              </Text>
            </View>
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
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                  marginLeft: 6,
                }}
              >
                {date}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: '#F1F5F9',
              marginTop: 8,
            }}
          >
            <Text
              style={{
                color: '#64748B',
                fontSize: 15,
                fontFamily: 'SpaceGrotesk_500Medium',
              }}
            >
              Total da Nota:
            </Text>
            <Text
              style={{
                color: '#059669',
                fontSize: 26,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              {formatCurrencyBRL(calculatedTotal)}
            </Text>
          </View>

          <View
            style={{
              backgroundColor: '#ECFDF5',
              borderWidth: 1,
              borderColor: '#A7F3D0',
              borderRadius: 12,
              padding: 12,
              marginTop: 12,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <CheckCircle2 size={16} color="#059669" />
            <Text
              style={{
                color: '#065F46',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_600SemiBold',
                marginLeft: 8,
                flex: 1,
              }}
            >
              {items.length} itens detectados e prontos para alimentar a base de
              preços do mês!
            </Text>
          </View>
        </View>

        <Text
          style={{
            color: '#0F172A',
            fontSize: 17,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: 12,
          }}
        >
          Produtos Encontrados na Nota ({items.length})
        </Text>

        {/* Lista de Itens Encontrados */}
        <View style={{ gap: 10 }}>
          {items.map((item) => (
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
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    marginBottom: 4,
                  }}
                >
                  <Text
                    style={{
                      color: '#0F172A',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginRight: 8,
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
                  {item.quantity} {item.unit} ×{' '}
                  {formatCurrencyBRL(item.unitPrice)}
                  {item.previousPrice && (
                    <Text style={{ color: '#94A3B8' }}>
                      {' '}
                      (era {formatCurrencyBRL(item.previousPrice)})
                    </Text>
                  )}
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
                  {formatCurrencyBRL(item.totalPrice)}
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemoveItem(item.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={{ marginTop: 4 }}
                >
                  <Trash2 size={16} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Barra Fixa Inferior de Confirmação */}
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
          onPress={handleConfirmAndSave}
          style={{
            backgroundColor: '#059669',
            paddingVertical: 16,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
          }}
        >
          <CheckCircle2 size={20} color="#FFFFFF" />
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginLeft: 8,
            }}
          >
            Salvar Compra e Atualizar Preços
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
