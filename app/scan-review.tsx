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
  Barcode,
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
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 12,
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
          <ArrowLeft size={20} color="#0F172A" />
        </TouchableOpacity>

        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            color: '#0F172A',
            fontSize: 18,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}
        >
          Conferência da Nota
        </Text>

        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 16, paddingTop: 14 }}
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
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Store size={18} color="#059669" />
              <Text
                numberOfLines={2}
                style={{
                  color: '#0F172A',
                  fontSize: 16,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 8,
                  flex: 1,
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
              <Calendar size={12} color="#64748B" />
              <Text
                style={{
                  color: '#475569',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                  marginLeft: 5,
                }}
              >
                {date}
              </Text>
            </View>
          </View>

          {initialData.accessKey && (
            <View
              style={{
                backgroundColor: '#F8FAFC',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 6,
                marginTop: 4,
                marginBottom: 4,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Barcode size={14} color="#64748B" />
              <Text
                numberOfLines={1}
                style={{
                  color: '#475569',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_500Medium',
                  marginLeft: 6,
                  flex: 1,
                }}
              >
                Chave NFC-e: {initialData.accessKey}
                {initialData.cnpjFormatted
                  ? ` • CNPJ ${initialData.cnpjFormatted}`
                  : ''}
              </Text>
            </View>
          )}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: '#F1F5F9',
              marginTop: 6,
            }}
          >
            <Text
              style={{
                color: '#64748B',
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_500Medium',
              }}
            >
              Total da Nota:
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
              {formatCurrencyBRL(calculatedTotal)}
            </Text>
          </View>

          <View
            style={{
              backgroundColor: '#ECFDF5',
              borderWidth: 1,
              borderColor: '#A7F3D0',
              borderRadius: 12,
              padding: 10,
              marginTop: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <CheckCircle2 size={16} color="#059669" />
            <Text
              style={{
                color: '#065F46',
                fontSize: 11,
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
            fontSize: 16,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: 10,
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
                  <PriceBadge
                    currentPrice={item.unitPrice}
                    previousPrice={item.previousPrice}
                  />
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
                  {formatCurrencyBRL(item.totalPrice)}
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemoveItem(item.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={{ marginTop: 6 }}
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
          paddingHorizontal: 16,
          paddingVertical: 12,
        }}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleConfirmAndSave}
          style={{
            backgroundColor: '#059669',
            paddingVertical: 15,
            paddingHorizontal: 16,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
          }}
        >
          <CheckCircle2 size={19} color="#FFFFFF" />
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
            Salvar Compra e Atualizar Preços
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
