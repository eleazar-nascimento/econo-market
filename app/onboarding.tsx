import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import Animated, {
  Easing,
  Extrapolation,
  FadeInDown,
  interpolate,
  SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  ArrowRight,
  Check,
  QrCode,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import {
  AnimatedPressable,
  MOTION_SPRING,
} from '../src/components/motion/MotionPrimitives';
import {
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '../src/utils/haptics';

export const ONBOARDING_STORAGE_KEY = '@economarket:onboarding_completed_v1';

interface SlideConfig {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  accentColor: string;
  accentBg: string;
}

const SLIDES: SlideConfig[] = [
  {
    id: 'list',
    badge: 'Lista Inteligente',
    title: 'Sua compra do mês no ritmo do corredor',
    subtitle:
      'Marque produtos com uma mão só, acompanhe o carrinho em tempo real e repita a cesta do mês passado com 1 toque.',
    accentColor: '#059669',
    accentBg: '#ECFDF5',
  },
  {
    id: 'inflation',
    badge: 'Radar de Inflação',
    title: 'Descubra na hora o que subiu ou barateou',
    subtitle:
      'Compare preços entre meses automaticamente e enxergue em verde onde você economizou e em vermelho o que pesou no bolso.',
    accentColor: '#0284C7',
    accentBg: '#E0F2FE',
  },
  {
    id: 'scanner',
    badge: 'NFC-e + Visão IA',
    title: 'Escaneie a nota fiscal em 2 segundos',
    subtitle:
      'Aponte para o QR Code da NFC-e ou fotografe o cupom. O app extrai cada item e atualiza seu histórico automaticamente.',
    accentColor: '#059669',
    accentBg: '#ECFDF5',
  },
];

/**
 * Cena 1: Mini-lista viva com checkbox elástico e barra de progresso animada.
 */
function SceneSmartList() {
  const checkScale = useSharedValue(0.8);
  const barWidth = useSharedValue(38);
  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    checkScale.value = withRepeat(
      withSequence(
        withDelay(400, withSpring(1.16, { damping: 10, stiffness: 220 })),
        withSpring(1, MOTION_SPRING),
        withDelay(1800, withTiming(0.85, { duration: 250 }))
      ),
      -1,
      false
    );

    barWidth.value = withRepeat(
      withSequence(
        withDelay(500, withSpring(88, { damping: 16, stiffness: 120 })),
        withDelay(1700, withTiming(38, { duration: 500 }))
      ),
      -1,
      false
    );
  }, [barWidth, checkScale, floatY]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${barWidth.value}%`,
  }));

  return (
    <Animated.View
      style={[
        {
          width: '100%',
          maxWidth: 310,
          backgroundColor: '#FFFFFF',
          borderRadius: 24,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          padding: 16,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.08,
          shadowRadius: 20,
          elevation: 5,
        },
        cardStyle,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <ShoppingBag size={15} color="#059669" />
          <Text
            style={{
              fontSize: 13,
              fontFamily: 'SpaceGrotesk_700Bold',
              color: '#0F172A',
            }}
          >
            Carrinho do Mês
          </Text>
        </View>
        <View
          style={{
            backgroundColor: '#ECFDF5',
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 999,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_700Bold',
              color: '#047857',
            }}
          >
            Ao vivo
          </Text>
        </View>
      </View>

      <View
        style={{
          height: 8,
          backgroundColor: '#F1F5F9',
          borderRadius: 999,
          overflow: 'hidden',
          marginBottom: 14,
        }}
      >
        <Animated.View
          style={[
            {
              height: '100%',
              backgroundColor: '#059669',
              borderRadius: 999,
            },
            progressStyle,
          ]}
        />
      </View>

      {[
        { name: 'Arroz Camil 5kg', price: 'R$ 29,90', tag: '-8%', checked: true },
        { name: 'Leite Integral 1L', price: 'R$ 4,89', tag: '-11%', checked: true },
        { name: 'Café Torrado 500g', price: 'R$ 19,38', tag: '+8%', checked: false },
      ].map((row, i) => (
        <View
          key={row.name}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 9,
            paddingHorizontal: 10,
            borderRadius: 12,
            backgroundColor: i === 1 ? '#F0FDF4' : '#F8FAFC',
            borderWidth: 1,
            borderColor: i === 1 ? '#BBF7D0' : '#E2E8F0',
            marginBottom: i < 2 ? 8 : 0,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <Animated.View
              style={[
                {
                  width: 22,
                  height: 22,
                  borderRadius: 7,
                  backgroundColor: row.checked ? '#059669' : '#FFFFFF',
                  borderWidth: 1.5,
                  borderColor: row.checked ? '#059669' : '#CBD5E1',
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                i === 1 ? checkStyle : undefined,
              ]}
            >
              {row.checked && <Check size={13} color="#FFFFFF" strokeWidth={3} />}
            </Animated.View>
            <Text
              style={{
                fontSize: 13,
                fontFamily: 'SpaceGrotesk_600SemiBold',
                color: '#0F172A',
              }}
            >
              {row.name}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 13,
              fontFamily: 'SpaceGrotesk_700Bold',
              color: '#0F172A',
            }}
          >
            {row.price}
          </Text>
        </View>
      ))}
    </Animated.View>
  );
}

/**
 * Cena 2: Mini-board comparativo com badge de economia e alerta pulsante.
 */
function SceneInflationRadar() {
  const pillScale = useSharedValue(1);
  const alertOpacity = useSharedValue(1);

  useEffect(() => {
    pillScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    alertOpacity.value = withRepeat(
      withSequence(
        withTiming(0.65, { duration: 900 }),
        withTiming(1, { duration: 900 })
      ),
      -1,
      false
    );
  }, [alertOpacity, pillScale]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pillScale.value }],
  }));

  const alertStyle = useAnimatedStyle(() => ({
    opacity: alertOpacity.value,
  }));

  return (
    <View
      style={{
        width: '100%',
        maxWidth: 310,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 16,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.08,
        shadowRadius: 20,
        elevation: 5,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 14,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontFamily: 'SpaceGrotesk_700Bold',
            color: '#0F172A',
          }}
        >
          Comparativo Mensal
        </Text>
        <Animated.View
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#ECFDF5',
              borderWidth: 1,
              borderColor: '#A7F3D0',
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 999,
              gap: 4,
            },
            pillStyle,
          ]}
        >
          <TrendingDown size={13} color="#059669" />
          <Text
            style={{
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_700Bold',
              color: '#047857',
            }}
          >
            -8,4% economia
          </Text>
        </Animated.View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          gap: 10,
          marginBottom: 12,
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: '#F8FAFC',
            borderRadius: 14,
            padding: 12,
            borderWidth: 1,
            borderColor: '#E2E8F0',
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              color: '#64748B',
              textTransform: 'uppercase',
            }}
          >
            Este Mês
          </Text>
          <Text
            style={{
              fontSize: 18,
              fontFamily: 'SpaceGrotesk_700Bold',
              color: '#0F172A',
              marginTop: 2,
            }}
          >
            R$ 289,30
          </Text>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: '#ECFDF5',
            borderRadius: 14,
            padding: 12,
            borderWidth: 1,
            borderColor: '#A7F3D0',
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              color: '#047857',
              textTransform: 'uppercase',
            }}
          >
            Você Poupou
          </Text>
          <Text
            style={{
              fontSize: 18,
              fontFamily: 'SpaceGrotesk_700Bold',
              color: '#059669',
              marginTop: 2,
            }}
          >
            -R$ 23,10
          </Text>
        </View>
      </View>

      <Animated.View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FEF2F2',
            borderWidth: 1,
            borderColor: '#FECACA',
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 9,
          },
          alertStyle,
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TrendingUp size={15} color="#DC2626" />
          <Text
            style={{
              fontSize: 12,
              fontFamily: 'SpaceGrotesk_700Bold',
              color: '#991B1B',
            }}
          >
            Azeite Extra Virgem 500ml
          </Text>
        </View>
        <Text
          style={{
            fontSize: 12,
            fontFamily: 'SpaceGrotesk_700Bold',
            color: '#DC2626',
          }}
        >
          +16,3%
        </Text>
      </Animated.View>
    </View>
  );
}

/**
 * Cena 3: Cupom fiscal com laser esmeralda animado extraindo preços.
 */
function SceneLaserScanner() {
  const laserY = useSharedValue(10);

  useEffect(() => {
    laserY.value = withRepeat(
      withSequence(
        withTiming(152, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(10, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [laserY]);

  const laserStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: laserY.value }],
  }));

  return (
    <View
      style={{
        width: '100%',
        maxWidth: 310,
        backgroundColor: '#0F172A',
        borderRadius: 24,
        padding: 18,
        overflow: 'hidden',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.16,
        shadowRadius: 20,
        elevation: 6,
      }}
    >
      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          padding: 14,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottomWidth: 1,
            borderBottomColor: '#E2E8F0',
            paddingBottom: 8,
            marginBottom: 10,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <QrCode size={16} color="#059669" />
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_700Bold',
                color: '#0F172A',
              }}
            >
              CUPOM NFC-e • SEFAZ
            </Text>
          </View>
          <Sparkles size={14} color="#059669" />
        </View>

        {[
          { item: '001 PATINHO MOIDO KG', val: 'R$ 38,90' },
          { item: '002 ARROZ CAMIL 5KG', val: 'R$ 29,90' },
          { item: '003 LEITE PIRACANJUBA', val: 'R$ 58,68' },
          { item: '004 DETERGENTE YPE', val: 'R$ 11,16' },
        ].map((line) => (
          <View
            key={line.item}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 7,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_500Medium',
                color: '#334155',
              }}
            >
              {line.item}
            </Text>
            <Text
              style={{
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_700Bold',
                color: '#059669',
              }}
            >
              {line.val}
            </Text>
          </View>
        ))}

        {/* Linha de Laser Esmeralda */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: 3,
              backgroundColor: '#10B981',
              shadowColor: '#10B981',
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.9,
              shadowRadius: 8,
            },
            laserStyle,
          ]}
        />
      </View>

      <View
        style={{
          marginTop: 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
        }}
      >
        <View
          style={{
            width: 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: '#10B981',
          }}
        />
        <Text
          style={{
            color: '#CBD5E1',
            fontSize: 12,
            fontFamily: 'SpaceGrotesk_600SemiBold',
          }}
        >
          QR Code instantâneo ou Foto com IA
        </Text>
      </View>
    </View>
  );
}

interface PaginationDotProps {
  index: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
}

function PaginationDot({ index, scrollX, pageWidth }: PaginationDotProps) {
  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * pageWidth,
      index * pageWidth,
      (index + 1) * pageWidth,
    ];
    const width = interpolate(
      scrollX.value,
      inputRange,
      [8, 28, 8],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.35, 1, 0.35],
      Extrapolation.CLAMP
    );
    return { width, opacity };
  });

  return (
    <Animated.View
      style={[
        {
          height: 8,
          borderRadius: 999,
          backgroundColor: '#059669',
        },
        dotStyle,
      ]}
    />
  );
}

interface SlideItemProps {
  slide: SlideConfig;
  index: number;
  width: number;
  scrollX: SharedValue<number>;
}

function SlideItem({ slide, index, width, scrollX }: SlideItemProps) {
  const parallaxStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * width,
      index * width,
      (index + 1) * width,
    ];
    const translateX = interpolate(
      scrollX.value,
      inputRange,
      [42, 0, -42],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      scrollX.value,
      inputRange,
      [0.92, 1, 0.92],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.45, 1, 0.45],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ translateX }, { scale }],
    };
  });

  return (
    <View
      style={{
        width,
        paddingHorizontal: 24,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={[
          {
            width: '100%',
            alignItems: 'center',
            marginBottom: 30,
          },
          parallaxStyle,
        ]}
      >
        {index === 0 && <SceneSmartList />}
        {index === 1 && <SceneInflationRadar />}
        {index === 2 && <SceneLaserScanner />}
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(80).duration(320)}
        style={{ alignItems: 'center', maxWidth: 330 }}
      >
        <View
          style={{
            backgroundColor: slide.accentBg,
            paddingHorizontal: 12,
            paddingVertical: 5,
            borderRadius: 999,
            marginBottom: 14,
          }}
        >
          <Text
            style={{
              color: slide.accentColor,
              fontSize: 12,
              fontFamily: 'SpaceGrotesk_700Bold',
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            {slide.badge}
          </Text>
        </View>

        <Text
          style={{
            color: '#0F172A',
            fontSize: 25,
            lineHeight: 31,
            fontFamily: 'SpaceGrotesk_700Bold',
            textAlign: 'center',
            marginBottom: 12,
          }}
        >
          {slide.title}
        </Text>

        <Text
          style={{
            color: '#475569',
            fontSize: 15,
            lineHeight: 22,
            fontFamily: 'SpaceGrotesk_400Regular',
            textAlign: 'center',
          }}
        >
          {slide.subtitle}
        </Text>
      </Animated.View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const safeWidth = Math.max(width, 320);

  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollX = useSharedValue(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIdx = Math.round(e.nativeEvent.contentOffset.x / safeWidth);
    setActiveIndex(Math.max(0, Math.min(SLIDES.length - 1, nextIdx)));
  };

  const finishOnboarding = async () => {
    triggerSuccessHaptic();
    try {
      await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Continua mesmo sem persistência em ambientes restritos
    }
    router.replace({
      pathname: '/(tabs)',
      params: { animateBoard: '1' },
    });
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      triggerSelectionHaptic();
      const next = activeIndex + 1;
      setActiveIndex(next);
      scrollRef.current?.scrollTo({ x: next * safeWidth, animated: true });
    } else {
      finishOnboarding();
    }
  };

  const isLastSlide = activeIndex === SLIDES.length - 1;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      {/* Topo: Marca + Botão Pular */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 8,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: '#059669',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShoppingBag size={17} color="#FFFFFF" />
          </View>
          <Text
            style={{
              color: '#0F172A',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}
          >
            EconoMarket
          </Text>
        </View>

        <AnimatedPressable
          testID="btn-skip-onboarding"
          onPress={finishOnboarding}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 999,
            backgroundColor: '#F1F5F9',
          }}
        >
          <Text
            style={{
              color: '#475569',
              fontSize: 12,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}
          >
            Pular
          </Text>
        </AnimatedPressable>
      </View>

      {/* Carrossel Horizontal com Parallax */}
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        onMomentumScrollEnd={handleMomentumEnd}
        contentContainerStyle={{ alignItems: 'center' }}
        style={{ flex: 1 }}
      >
        {SLIDES.map((slide, index) => (
          <SlideItem
            key={slide.id}
            slide={slide}
            index={index}
            width={safeWidth}
            scrollX={scrollX}
          />
        ))}
      </Animated.ScrollView>

      {/* Rodapé: Indicador Líquido + Botão Principal */}
      <View
        style={{
          paddingHorizontal: 24,
          paddingBottom: 24,
          paddingTop: 10,
          gap: 20,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {SLIDES.map((s, idx) => (
            <PaginationDot
              key={s.id}
              index={idx}
              scrollX={scrollX}
              pageWidth={safeWidth}
            />
          ))}
        </View>

        <AnimatedPressable
          testID={isLastSlide ? 'btn-finish-onboarding' : 'btn-next-onboarding'}
          onPress={handleNext}
          style={{
            backgroundColor: '#059669',
            borderRadius: 16,
            paddingVertical: 16,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            shadowColor: '#059669',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.25,
            shadowRadius: 12,
            elevation: 4,
          }}
        >
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}
          >
            {isLastSlide ? 'Começar a Economizar' : 'Continuar'}
          </Text>
          <ArrowRight size={19} color="#FFFFFF" strokeWidth={2.5} />
        </AnimatedPressable>
      </View>
    </SafeAreaView>
  );
}
