import React from 'react';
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
  Store,
  Calendar,
  Receipt,
  Copy,
  QrCode,
  Sparkles,
  Barcode,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useShoppingStore } from '../src/store/shoppingStore';
import { formatCurrencyBRL } from '../src/services/pricingService';
import { PriceBadge } from '../src/components/PriceBadge';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { triggerSuccessHaptic } from '../src/utils/haptics';

export default function PurchaseDetailScreen() {
  const router = useRouter();
  const { selectedPurchase, cloneSpecificMonthList } = useShoppingStore();

  if (!selectedPurchase) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: '#F8FAFC',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Receipt size={48} color="#94A3B8" />
        <Text
          style={{
            color: '#334155',
            fontSize: 17,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginTop: 16,
          }}
        >
          Nenhuma compra selecionada
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            marginTop: 16,
            backgroundColor: '#059669',
            paddingHorizontal: 24,
            paddingVertical: 12,
            borderRadius: 12,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontFamily: 'SpaceGrotesk_700Bold' }}>
            Voltar
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handleCloneToCurrent = () => {
    triggerSuccessHaptic();
    cloneSpecificMonthList(selectedPurchase.monthId);
    Alert.alert(
      'Itens Importados!',
      `Os ${selectedPurchase.items.length} itens desta compra foram clonados para sua lista de compras atual.`,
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
          Detalhes da Compra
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
            borderWidth: 1,
            borderColor: '#E2E8F0',
            borderRadius: 24,
            padding: 20,
            marginBottom: 20,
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
            <View style={{ flex: 1, marginRight: 12 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <Store size={18} color="#059669" />
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 19,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  {selectedPurchase.storeName}
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 4,
                  flexWrap: 'wrap',
                }}
              >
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
                    {selectedPurchase.date}
                  </Text>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor:
                      selectedPurchase.origin === 'qr_nfce' ? '#ECFDF5' : '#F3E8FF',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor:
                      selectedPurchase.origin === 'qr_nfce' ? '#D1FAE5' : '#E9D5FF',
                  }}
                >
                  {selectedPurchase.origin === 'qr_nfce' ? (
                    <>
                      <QrCode size={12} color="#059669" />
                      <Text
                        style={{
                          color: '#047857',
                          fontSize: 12,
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
                          fontSize: 12,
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
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                }}
              >
                Total do Cupom
              </Text>
              <Text
                style={{
                  color: '#059669',
                  fontSize: 30,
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
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_500Medium',
                }}
              >
                Volume
              </Text>
              <Text
                style={{
                  color: '#1E293B',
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
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_500Medium',
                  marginLeft: 8,
                  flex: 1,
                }}
              >
                Chave: {selectedPurchase.nfeAccessKey}
              </Text>
            </View>
          )}
        </View>

        {/* Título da Lista de Itens */}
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

        {/* Lista de Itens */}
        <View style={{ gap: 10 }}>
          {selectedPurchase.items.map((item, idx) => (
            <Animated.View
              key={item.id}
              entering={FadeInDown.delay(Math.min(idx * 40, 400)).duration(260)}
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

                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text
                    style={{
                      color: '#64748B',
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_500Medium',
                    }}
                  >
                    {item.quantity} {item.unit} × {formatCurrencyBRL(item.unitPrice)}
                  </Text>
                  {item.category && (
                    <Text
                      style={{
                        color: '#94A3B8',
                        fontSize: 12,
                        fontFamily: 'SpaceGrotesk_500Medium',
                        marginLeft: 8,
                      }}
                    >
                      • {item.category}
                    </Text>
                  )}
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
                  {formatCurrencyBRL(item.totalPrice)}
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </ScrollView>

      {/* Botão Fixo Inferior de Reutilização */}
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
          paddingVertical: 16,
        }}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleCloneToCurrent}
          style={{
            backgroundColor: '#059669',
            paddingVertical: 16,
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
  );
}
