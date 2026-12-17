import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  MapPin,
  Store,
  Sparkles,
  TrendingDown,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Split,
  QrCode,
  Wifi,
  WifiOff,
  Crosshair,
} from 'lucide-react-native';
import { useShoppingStore } from '../src/store/shoppingStore';
import {
  StorePriceObservation,
  buildObservationsFromLocalPurchases,
  fetchNearbyObservationsFromSupabase,
  isSupabaseConfigured,
  simulateBasketAcrossStores,
} from '../src/services/basketRadarService';
import {
  UserLocationPoint,
  geocodeBrazilianCep,
  getSavedUserLocation,
  requestDeviceLocation,
} from '../src/services/locationService';
import { formatCurrencyBRL } from '../src/services/pricingService';
import {
  AnimatedCurrency,
  AnimatedPressable,
  AnimatedProgressBar,
  ScreenTransition,
  StaggeredReveal,
} from '../src/components/motion/MotionPrimitives';
import {
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '../src/utils/haptics';

const RADIUS_OPTIONS = [3, 5, 10];

export default function BasketRadarScreen() {
  const router = useRouter();
  const { items, purchases, productAliases } = useShoppingStore();

  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [expandedStoreKey, setExpandedStoreKey] = useState<string | null>(null);
  const [communityObs, setCommunityObs] = useState<StorePriceObservation[] | null>(
    null
  );
  const [isLoadingCloud, setIsLoadingCloud] = useState<boolean>(false);
  const [userLocation, setUserLocation] = useState<UserLocationPoint | null>(
    null
  );
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [showCepInput, setShowCepInput] = useState<boolean>(false);
  const [cepText, setCepText] = useState<string>('');
  const [cepError, setCepError] = useState<string | null>(null);

  const supabaseActive = isSupabaseConfigured();

  // Obtém localização real do celular (GPS) ou última salva; exibe campo de CEP se negado
  useEffect(() => {
    let mounted = true;

    async function initLocation() {
      setIsLocating(true);
      const saved = await getSavedUserLocation();
      if (mounted && saved) {
        setUserLocation(saved);
      }

      const { location, permissionDenied } = await requestDeviceLocation();
      if (!mounted) return;

      if (location) {
        setUserLocation(location);
        setShowCepInput(false);
      } else if (!saved && permissionDenied) {
        setShowCepInput(true);
      }
      setIsLocating(false);
    }

    void initLocation();

    return () => {
      mounted = false;
    };
  }, []);

  const handleRefreshGps = async () => {
    triggerSelectionHaptic();
    setIsLocating(true);
    setCepError(null);
    const { location, permissionDenied } = await requestDeviceLocation();
    if (location) {
      setUserLocation(location);
      setShowCepInput(false);
      triggerSuccessHaptic();
    } else if (permissionDenied) {
      setShowCepInput(true);
    }
    setIsLocating(false);
  };

  const handleApplyCep = async () => {
    setCepError(null);
    const clean = cepText.replace(/\D/g, '');
    if (clean.length !== 8) {
      setCepError('Digite um CEP válido com 8 números.');
      return;
    }
    setIsLocating(true);
    const resolved = await geocodeBrazilianCep(clean);
    setIsLocating(false);
    if (resolved) {
      triggerSuccessHaptic();
      setUserLocation(resolved);
      setShowCepInput(false);
      setCepText('');
    } else {
      setCepError('CEP não encontrado. Verifique os números e tente novamente.');
    }
  };

  useEffect(() => {
    if (!supabaseActive || items.length === 0 || !userLocation) {
      setCommunityObs(null);
      return;
    }

    let mounted = true;
    setIsLoadingCloud(true);

    fetchNearbyObservationsFromSupabase({
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
      radiusKm,
      items,
    })
      .then((rows) => {
        if (!mounted) return;
        setCommunityObs(rows);
      })
      .finally(() => {
        if (mounted) setIsLoadingCloud(false);
      });

    return () => {
      mounted = false;
    };
  }, [supabaseActive, radiusKm, items, userLocation]);

  const localObs = useMemo(
    () => buildObservationsFromLocalPurchases(purchases, productAliases),
    [purchases, productAliases]
  );

  const radarResult = useMemo(() => {
    const useCloud = Boolean(communityObs && communityObs.length > 0);
    const mergedObs = useCloud ? [...communityObs!, ...localObs] : localObs;

    return simulateBasketAcrossStores(items, mergedObs, {
      radiusKm,
      mode: useCloud ? 'community_supabase' : 'personal_radar',
      aliases: productAliases,
    });
  }, [items, communityObs, localObs, radiusKm, productAliases]);

  const handleToggleExpand = (storeKey: string) => {
    triggerSelectionHaptic();
    setExpandedStoreKey((prev) => (prev === storeKey ? null : storeKey));
  };

  const getRankMedal = (idx: number) => {
    if (idx === 0) return '1º';
    if (idx === 1) return '2º';
    if (idx === 2) return '3º';
    return `${idx + 1}º`;
  };

  const getConfidenceColors = (level: 'alta' | 'media' | 'parcial') => {
    if (level === 'alta') {
      return { bg: '#ECFDF5', border: '#A7F3D0', text: '#047857', label: 'Alta confiança' };
    }
    if (level === 'media') {
      return { bg: '#FEF3C7', border: '#FDE68A', text: '#B45309', label: 'Confiança média' };
    }
    return { bg: '#F1F5F9', border: '#CBD5E1', text: '#475569', label: 'Dados parciais' };
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      edges={['top', 'left', 'right']}
    >
      {/* Cabeçalho */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: '#FFFFFF',
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <TouchableOpacity
            testID="btn-close-basket-radar"
            onPress={() => {
              triggerSelectionHaptic();
              router.back();
            }}
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              backgroundColor: '#F1F5F9',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 10,
            }}
          >
            <ArrowLeft size={19} color="#0F172A" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: '#047857',
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_700Bold',
                textTransform: 'uppercase',
                letterSpacing: 0.6,
              }}
            >
              Radar de Supermercados
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                color: '#0F172A',
                fontSize: 19,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              Onde Sai Mais Barato Hoje
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor:
              radarResult.mode === 'community_supabase' ? '#ECFDF5' : '#F1F5F9',
            borderWidth: 1,
            borderColor:
              radarResult.mode === 'community_supabase' ? '#A7F3D0' : '#E2E8F0',
            paddingHorizontal: 9,
            paddingVertical: 5,
            borderRadius: 999,
          }}
        >
          {radarResult.mode === 'community_supabase' ? (
            <Wifi size={12} color="#059669" />
          ) : (
            <WifiOff size={12} color="#64748B" />
          )}
          <Text
            style={{
              fontSize: 10,
              fontFamily: 'SpaceGrotesk_700Bold',
              color:
                radarResult.mode === 'community_supabase'
                  ? '#047857'
                  : '#475569',
            }}
          >
            {radarResult.mode === 'community_supabase'
              ? 'Comunidade'
              : 'Radar Pessoal'}
          </Text>
        </View>
      </View>

      {/* Barra de Localização Real (GPS / CEP) + Seletor de Raio */}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: '#F1F5F9',
          gap: 10,
        }}
      >
        <View
          style={{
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
            <Crosshair size={14} color="#059669" />
            <Text
              numberOfLines={1}
              style={{
                color: '#0F172A',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_600SemiBold',
                flex: 1,
              }}
            >
              {isLocating
                ? 'Obtendo localização real...'
                : userLocation
                ? userLocation.label
                : 'Defina seu GPS ou CEP para medir distâncias'}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity
              onPress={handleRefreshGps}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: '#ECFDF5',
                borderWidth: 1,
                borderColor: '#A7F3D0',
              }}
            >
              <Text
                style={{
                  color: '#047857',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                GPS
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                triggerSelectionHaptic();
                setShowCepInput((prev) => !prev);
              }}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: '#F1F5F9',
                borderWidth: 1,
                borderColor: '#E2E8F0',
              }}
            >
              <Text
                style={{
                  color: '#334155',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                CEP
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {showCepInput && (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={cepText}
                onChangeText={setCepText}
                placeholder="Digite seu CEP (ex: 29100-000)"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                maxLength={9}
                style={{
                  flex: 1,
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  color: '#0F172A',
                  fontSize: 13,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                }}
              />
              <TouchableOpacity
                onPress={handleApplyCep}
                style={{
                  backgroundColor: '#059669',
                  paddingHorizontal: 14,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_700Bold',
                  }}
                >
                  Usar
                </Text>
              </TouchableOpacity>
            </View>
            {cepError && (
              <Text
                style={{
                  color: '#DC2626',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_500Medium',
                }}
              >
                {cepError}
              </Text>
            )}
          </View>
        )}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MapPin size={15} color="#059669" />
            <Text
              style={{
                color: '#475569',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_600SemiBold',
              }}
            >
              Raio de busca:
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 6 }}>
            {RADIUS_OPTIONS.map((km) => {
              const active = radiusKm === km;
              return (
                <TouchableOpacity
                  key={km}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setRadiusKm(km);
                  }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: active ? '#059669' : '#F1F5F9',
                    borderWidth: 1,
                    borderColor: active ? '#059669' : '#E2E8F0',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      color: active ? '#FFFFFF' : '#334155',
                    }}
                  >
                    {km} km
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 16, paddingTop: 14 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <ScreenTransition transitionKey={`${radiusKm}-${radarResult.mode}`}>
          {/* Resumo da Lista Simulada */}
          <View
            style={{
              backgroundColor: '#0F172A',
              borderRadius: 18,
              padding: 16,
              marginBottom: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text
                style={{
                  color: '#94A3B8',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                Sua Lista Atual ({items.length} itens)
              </Text>
              <AnimatedCurrency
                value={radarResult.currentListTotal}
                style={{
                  color: '#FFFFFF',
                  fontSize: 22,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginTop: 2,
                }}
              />
              <Text
                style={{
                  color: '#CBD5E1',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_400Regular',
                  marginTop: 4,
                }}
              >
                {isLoadingCloud
                  ? 'Consultando preços recentes na região...'
                  : radarResult.mode === 'community_supabase'
                  ? 'Cruzando notas anônimas da comunidade via Supabase'
                  : 'Comparando automaticamente seus mercados escaneados'}
              </Text>
            </View>

            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={22} color="#10B981" />
            </View>
          </View>

          {/* Ranking de Supermercados */}
          {radarResult.rankings.length === 0 ? (
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                borderRadius: 20,
                padding: 24,
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: '#ECFDF5',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <Store size={26} color="#059669" />
              </View>
              <Text
                style={{
                  color: '#0F172A',
                  fontSize: 17,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  textAlign: 'center',
                }}
              >
                Ative o Radar da sua Região
              </Text>
              <Text
                style={{
                  color: '#64748B',
                  fontSize: 13,
                  fontFamily: 'SpaceGrotesk_400Regular',
                  textAlign: 'center',
                  marginTop: 6,
                  lineHeight: 19,
                }}
              >
                Escaneie notas fiscais de 2 ou mais mercados para comparar
                automaticamente onde sua cesta sai mais barata.
              </Text>

              <AnimatedPressable
                onPress={() => {
                  triggerSuccessHaptic();
                  router.replace('/(tabs)/scanner');
                }}
                style={{
                  marginTop: 16,
                  backgroundColor: '#059669',
                  paddingVertical: 13,
                  paddingHorizontal: 20,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <QrCode size={17} color="#FFFFFF" />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                  }}
                >
                  Escanear Primeira Nota
                </Text>
              </AnimatedPressable>
            </View>
          ) : (
            <>
              <Text
                style={{
                  color: '#0F172A',
                  fontSize: 15,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginBottom: 10,
                }}
              >
                Ranking de Economia ({radarResult.rankings.length} mercados)
              </Text>

              {radarResult.rankings.map((store, idx) => {
                const isBest = idx === 0;
                const isExpanded = expandedStoreKey === store.storeKey;
                const conf = getConfidenceColors(store.confidenceLevel);

                return (
                  <StaggeredReveal key={store.storeKey} index={idx}>
                    <View
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderWidth: isBest ? 1.5 : 1,
                        borderColor: isBest ? '#059669' : '#E2E8F0',
                        borderRadius: 18,
                        padding: 14,
                        marginBottom: 12,
                      }}
                    >
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => handleToggleExpand(store.storeKey)}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              flex: 1,
                            }}
                          >
                            <View
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 11,
                                backgroundColor: isBest ? '#059669' : '#F1F5F9',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: 10,
                              }}
                            >
                              <Text
                                style={{
                                  color: isBest ? '#FFFFFF' : '#475569',
                                  fontSize: 13,
                                  fontFamily: 'SpaceGrotesk_700Bold',
                                }}
                              >
                                {getRankMedal(idx)}
                              </Text>
                            </View>

                            <View style={{ flex: 1 }}>
                              <Text
                                numberOfLines={1}
                                style={{
                                  color: '#0F172A',
                                  fontSize: 15,
                                  fontFamily: 'SpaceGrotesk_700Bold',
                                }}
                              >
                                {store.storeName}
                              </Text>
                              <Text
                                style={{
                                  color: '#64748B',
                                  fontSize: 11,
                                  fontFamily: 'SpaceGrotesk_500Medium',
                                  marginTop: 2,
                                }}
                              >
                                {store.distanceKm !== undefined
                                  ? `${store.distanceKm} km • `
                                  : ''}
                                {store.freshnessLabel}
                              </Text>
                            </View>
                          </View>

                          <View style={{ alignItems: 'flex-end' }}>
                            <AnimatedCurrency
                              value={store.estimatedBasketTotal}
                              style={{
                                color: isBest ? '#059669' : '#0F172A',
                                fontSize: 18,
                                fontFamily: 'SpaceGrotesk_700Bold',
                              }}
                            />
                            {store.savingsVsHighestStore > 0 && (
                              <View
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  gap: 3,
                                  marginTop: 2,
                                }}
                              >
                                <TrendingDown size={12} color="#059669" />
                                <Text
                                  style={{
                                    color: '#047857',
                                    fontSize: 11,
                                    fontFamily: 'SpaceGrotesk_700Bold',
                                  }}
                                >
                                  Poupa {formatCurrencyBRL(store.savingsVsHighestStore)}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>

                        {/* Selo de Cobertura + Barra */}
                        <View style={{ marginTop: 12 }}>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginBottom: 6,
                            }}
                          >
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 5,
                              }}
                            >
                              <ShieldCheck size={13} color={conf.text} />
                              <Text
                                style={{
                                  color: '#475569',
                                  fontSize: 11,
                                  fontFamily: 'SpaceGrotesk_600SemiBold',
                                }}
                              >
                                {store.confirmedItemsCount} de{' '}
                                {store.totalItemsCount} itens confirmados (
                                {store.coveragePercent}%)
                              </Text>
                            </View>

                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                backgroundColor: conf.bg,
                                borderWidth: 1,
                                borderColor: conf.border,
                                paddingHorizontal: 8,
                                paddingVertical: 2,
                                borderRadius: 999,
                              }}
                            >
                              <Text
                                style={{
                                  color: conf.text,
                                  fontSize: 10,
                                  fontFamily: 'SpaceGrotesk_700Bold',
                                }}
                              >
                                {conf.label}
                              </Text>
                              {isExpanded ? (
                                <ChevronUp size={12} color={conf.text} />
                              ) : (
                                <ChevronDown size={12} color={conf.text} />
                              )}
                            </View>
                          </View>

                          <AnimatedProgressBar
                            progress={store.coveragePercent}
                            height={6}
                            fillColor={isBest ? '#059669' : '#64748B'}
                            completedColor="#059669"
                          />
                        </View>
                      </TouchableOpacity>

                      {/* Detalhamento Item a Item Expansível */}
                      {isExpanded && (
                        <View
                          style={{
                            marginTop: 12,
                            paddingTop: 10,
                            borderTopWidth: 1,
                            borderTopColor: '#F1F5F9',
                            gap: 8,
                          }}
                        >
                          {store.itemQuotes.map((q) => (
                            <View
                              key={q.itemId}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                              }}
                            >
                              <View style={{ flex: 1, marginRight: 8 }}>
                                <Text
                                  numberOfLines={1}
                                  style={{
                                    color: '#0F172A',
                                    fontSize: 12,
                                    fontFamily: 'SpaceGrotesk_600SemiBold',
                                  }}
                                >
                                  {q.itemName}
                                </Text>
                                <Text
                                  style={{
                                    color: q.isConfirmed ? '#059669' : '#94A3B8',
                                    fontSize: 10,
                                    fontFamily: 'SpaceGrotesk_500Medium',
                                  }}
                                >
                                  {q.quantity} {q.unit} ×{' '}
                                  {formatCurrencyBRL(q.unitPrice)} •{' '}
                                  {q.isConfirmed
                                    ? 'Confirmado em nota'
                                    : 'Estimado (mediana)'}
                                </Text>
                              </View>
                              <Text
                                style={{
                                  color: '#0F172A',
                                  fontSize: 13,
                                  fontFamily: 'SpaceGrotesk_700Bold',
                                }}
                              >
                                {formatCurrencyBRL(q.lineTotal)}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  </StaggeredReveal>
                );
              })}

              {/* Sugestão de Compra Inteligente Dividida */}
              {radarResult.splitSuggestion && (
                <StaggeredReveal index={radarResult.rankings.length}>
                  <View
                    style={{
                      backgroundColor: '#ECFDF5',
                      borderWidth: 1,
                      borderColor: '#A7F3D0',
                      borderRadius: 18,
                      padding: 15,
                      marginTop: 4,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <Split size={17} color="#059669" />
                      <Text
                        style={{
                          color: '#047857',
                          fontSize: 14,
                          fontFamily: 'SpaceGrotesk_700Bold',
                        }}
                      >
                        Compra Inteligente Dividida
                      </Text>
                    </View>
                    <Text
                      style={{
                        color: '#1E293B',
                        fontSize: 13,
                        fontFamily: 'SpaceGrotesk_500Medium',
                        lineHeight: 19,
                      }}
                    >
                      Comprando {radarResult.splitSuggestion.storeAItemsCount}{' '}
                      itens no{' '}
                      <Text style={{ fontFamily: 'SpaceGrotesk_700Bold' }}>
                        {radarResult.splitSuggestion.storeAName}
                      </Text>{' '}
                      e {radarResult.splitSuggestion.storeBItemsCount} itens no{' '}
                      <Text style={{ fontFamily: 'SpaceGrotesk_700Bold' }}>
                        {radarResult.splitSuggestion.storeBName}
                      </Text>
                      , sua cesta cai para{' '}
                      <Text
                        style={{
                          color: '#047857',
                          fontFamily: 'SpaceGrotesk_700Bold',
                        }}
                      >
                        {formatCurrencyBRL(
                          radarResult.splitSuggestion.combinedTotal
                        )}
                      </Text>{' '}
                      (+
                      {formatCurrencyBRL(
                        radarResult.splitSuggestion.extraSavingsOverBestSingle
                      )}{' '}
                      de economia extra).
                    </Text>
                  </View>
                </StaggeredReveal>
              )}
            </>
          )}
        </ScreenTransition>
      </ScrollView>
    </SafeAreaView>
  );
}
