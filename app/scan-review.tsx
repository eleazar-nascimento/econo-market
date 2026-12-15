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
  Link2,
} from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  useShoppingStore,
  AVAILABLE_TARGET_MONTHS,
  getMonthMetadata,
  getCurrentYearMonthId,
} from '../src/store/shoppingStore';
import {
  ScannedInvoiceResult,
  ScannedInvoiceItem,
} from '../src/services/nfceParser';
import { PriceBadge } from '../src/components/PriceBadge';
import Animated, { FadeInDown, FadeOutLeft } from 'react-native-reanimated';
import { LAYOUT_SPRING } from '../src/components/motion/MotionPrimitives';
import { resolveCanonicalProduct } from '../src/services/productNormalizer';
import { publishAnonymousReceiptToSupabase } from '../src/services/basketRadarService';
import { formatCurrencyBRL } from '../src/services/pricingService';
import {
  triggerSuccessHaptic,
  triggerSelectionHaptic,
} from '../src/utils/haptics';

function extractYearMonthFromDate(dateStr?: string): string | undefined {
  if (!dateStr) return undefined;
  const isoMatch = dateStr.match(/^(20\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}`;
  const brMatch = dateStr.match(/(\d{2})\/(\d{2})\/(20\d{2})/);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}`;
  return undefined;
}

export default function ScanReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ data?: string }>();
  const {
    importScannedInvoice,
    targetScanMonthId,
    setTargetScanMonthId,
    getCanonicalCatalog,
    productAliases,
    registerProductAlias,
  } = useShoppingStore();

  const initialData: ScannedInvoiceResult = params.data
    ? JSON.parse(params.data)
    : {
        storeName: 'Supermercado Local',
        date: new Date().toISOString().split('T')[0],
        totalAmount: 0,
        origin: 'qr_nfce',
        items: [],
      };

  const detectedInvoiceMonthId = extractYearMonthFromDate(initialData.date);

  const [items, setItems] = useState<ScannedInvoiceItem[]>(initialData.items);
  const [dismissedSuggestions, setDismissedSuggestions] = useState<
    Record<string, boolean>
  >({});
  const [rawNameByItemId] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const it of initialData.items) {
      map[it.id] = it.name;
    }
    return map;
  });
  const catalog = getCanonicalCatalog();
  const [storeName] = useState(initialData.storeName);
  const [date] = useState(initialData.date);
  const [selectedTargetMonthId, setSelectedTargetMonthId] = useState<string>(
    initialData.targetMonthId ||
      detectedInvoiceMonthId ||
      targetScanMonthId ||
      getCurrentYearMonthId()
  );

  const targetMonthMeta = getMonthMetadata(selectedTargetMonthId);
  const calculatedTotal = items.reduce((acc, i) => acc + i.totalPrice, 0);

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleLinkAlias = (
    item: ScannedInvoiceItem,
    canonicalName: string,
    matchedPreviousPrice?: number
  ) => {
    triggerSuccessHaptic();
    const originalRaw = rawNameByItemId[item.id] || item.name;
    registerProductAlias({
      rawName: originalRaw,
      canonicalName,
      unit: item.unit,
      storeName,
      storeCnpj: initialData.cnpjFormatted,
      confidence: 1,
    });
    setItems((prev) =>
      prev.map((it) =>
        it.id === item.id
          ? {
              ...it,
              name: canonicalName,
              previousPrice: it.previousPrice ?? matchedPreviousPrice,
            }
          : it
      )
    );
    setDismissedSuggestions((prev) => ({ ...prev, [item.id]: true }));
  };

  const handleConfirmAndSave = () => {
    triggerSuccessHaptic();
    setTargetScanMonthId(selectedTargetMonthId);
    importScannedInvoice(
      {
        ...initialData,
        targetMonthId: selectedTargetMonthId,
        items,
        totalAmount: calculatedTotal,
      },
      selectedTargetMonthId
    );
    // Telemetria anônima para o Radar Coletivo no Supabase (quando configurado no .env)
    void publishAnonymousReceiptToSupabase({
      storeCnpj: initialData.cnpjFormatted,
      storeName,
      origin: initialData.origin,
      items: items.map((it) => ({
        rawName: rawNameByItemId[it.id] || it.name,
        canonicalName: it.name,
        unit: it.unit,
        unitPrice: it.unitPrice,
        barcode: it.barcode,
      })),
    });

    Alert.alert(
      `Salvo em ${targetMonthMeta.label}! 🎉`,
      `${items.length} produtos foram registrados em ${targetMonthMeta.label} e o comparativo entre meses já foi atualizado.`,
      [
        {
          text: `Ver ${targetMonthMeta.shortLabel}/${String(targetMonthMeta.year).slice(-2)}`,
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
              {items.length} itens detectados para registrar em{' '}
              {targetMonthMeta.label}!
            </Text>
          </View>
        </View>

        {/* Seletor de Mês de Destino da Nota Fiscal */}
        <View
          testID="month-selector-review"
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
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Calendar size={16} color="#059669" />
              <Text
                numberOfLines={1}
                style={{
                  color: '#0F172A',
                  fontSize: 13,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 6,
                  flex: 1,
                }}
              >
                Mês de Destino da Nota:
              </Text>
            </View>
            <View
              style={{
                backgroundColor: '#ECFDF5',
                borderWidth: 1,
                borderColor: '#A7F3D0',
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text
                style={{
                  color: '#047857',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                {targetMonthMeta.label}
              </Text>
            </View>
          </View>

          <Text
            style={{
              color: '#64748B',
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_400Regular',
              marginBottom: 10,
            }}
          >
            Escolha em qual mês esta compra deve entrar para comparar preços e histórico:
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {AVAILABLE_TARGET_MONTHS.map((m) => {
              const isSelected = m.id === selectedTargetMonthId;
              const isDetectedFromNote = m.id === detectedInvoiceMonthId;
              const isCurrent = m.id === getCurrentYearMonthId();

              return (
                <TouchableOpacity
                  key={m.id}
                  testID={`select-target-month-${m.id}`}
                  activeOpacity={0.8}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setSelectedTargetMonthId(m.id);
                    setTargetScanMonthId(m.id);
                  }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 12,
                    borderWidth: 1.5,
                    backgroundColor: isSelected ? '#059669' : '#F8FAFC',
                    borderColor: isSelected
                      ? '#059669'
                      : isDetectedFromNote
                      ? '#10B981'
                      : '#E2E8F0',
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      color: isSelected ? '#FFFFFF' : '#334155',
                    }}
                  >
                    {m.shortLabel}/{String(m.year).slice(-2)}
                    {isDetectedFromNote
                      ? ' (Data da Nota)'
                      : isCurrent
                      ? ' (Atual)'
                      : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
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
          {items.map((item, idx) => {
            const matchSuggestion = !dismissedSuggestions[item.id]
              ? resolveCanonicalProduct(
                  {
                    rawName: item.name,
                    unit: item.unit,
                    barcode: item.barcode,
                    storeName,
                    storeCnpj: initialData.cnpjFormatted,
                  },
                  catalog,
                  productAliases
                )
              : null;

            const showAliasChip =
              matchSuggestion?.needsConfirmation &&
              matchSuggestion.canonicalName !== item.name;

            return (
            <Animated.View
              key={item.id}
              entering={FadeInDown.delay(Math.min(idx * 40, 400)).duration(260)}
              exiting={FadeOutLeft.duration(200)}
              layout={LAYOUT_SPRING}
              style={{
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: showAliasChip ? '#A7F3D0' : '#E2E8F0',
                borderRadius: 16,
                padding: 14,
              }}
            >
              <View
                style={{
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

              {showAliasChip && matchSuggestion && (
                <View
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: '#F1F5F9',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      flex: 1,
                      gap: 6,
                    }}
                  >
                    <Link2 size={14} color="#059669" />
                    <Text
                      numberOfLines={2}
                      style={{
                        color: '#334155',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_500Medium',
                        flex: 1,
                      }}
                    >
                      Mesmo que{' '}
                      <Text
                        style={{
                          color: '#047857',
                          fontFamily: 'SpaceGrotesk_700Bold',
                        }}
                      >
                        {matchSuggestion.canonicalName}
                      </Text>
                      ?
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() =>
                        handleLinkAlias(
                          item,
                          matchSuggestion.canonicalName,
                          matchSuggestion.matchedEntry?.lastPrice
                        )
                      }
                      style={{
                        backgroundColor: '#059669',
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 8,
                      }}
                    >
                      <Text
                        style={{
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontFamily: 'SpaceGrotesk_700Bold',
                        }}
                      >
                        Vincular
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        setDismissedSuggestions((prev) => ({
                          ...prev,
                          [item.id]: true,
                        }))
                      }
                      style={{
                        backgroundColor: '#F1F5F9',
                        paddingHorizontal: 8,
                        paddingVertical: 5,
                        borderRadius: 8,
                      }}
                    >
                      <Text
                        style={{
                          color: '#64748B',
                          fontSize: 11,
                          fontFamily: 'SpaceGrotesk_600SemiBold',
                        }}
                      >
                        Separar
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </Animated.View>
            );
          })}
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
          testID="btn-save-scan-review"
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
            Salvar em {targetMonthMeta.label} •{' '}
            {formatCurrencyBRL(calculatedTotal)}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
