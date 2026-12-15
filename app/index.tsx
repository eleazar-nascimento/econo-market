import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Href, Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ShoppingBag, Sparkles } from 'lucide-react-native';
import { ONBOARDING_STORAGE_KEY } from './onboarding';

const SPLASH_DURATION_MS = 1350;

export default function RootIndex() {
  const [target, setTarget] = useState<'loading' | 'onboarding' | 'tabs'>(
    'loading'
  );

  // Valores de animação na UI Thread
  const containerOpacity = useSharedValue(1);
  const containerScale = useSharedValue(1);
  const logoScale = useSharedValue(0.55);
  const logoRotate = useSharedValue(-10);
  const ringScale = useSharedValue(0.7);
  const ringOpacity = useSharedValue(0.45);
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(16);
  const subtitleOpacity = useSharedValue(0);
  const subtitleY = useSharedValue(12);
  const progressWidth = useSharedValue(0);

  useEffect(() => {
    // 1. Entrada do logo com física de mola + aura expansiva
    logoScale.value = withSpring(1, {
      damping: 13,
      stiffness: 170,
      mass: 0.8,
    });
    logoRotate.value = withSpring(0, {
      damping: 14,
      stiffness: 150,
    });

    ringScale.value = withDelay(
      120,
      withTiming(1.65, { duration: 900, easing: Easing.out(Easing.cubic) })
    );
    ringOpacity.value = withDelay(
      120,
      withTiming(0, { duration: 900, easing: Easing.out(Easing.cubic) })
    );

    // 2. Entrada em cascata do título e subtítulo
    titleOpacity.value = withDelay(
      200,
      withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) })
    );
    titleY.value = withDelay(
      200,
      withSpring(0, { damping: 18, stiffness: 160 })
    );

    subtitleOpacity.value = withDelay(
      340,
      withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) })
    );
    subtitleY.value = withDelay(
      340,
      withSpring(0, { damping: 18, stiffness: 160 })
    );

    // 3. Barra discreta de carregamento sincronizada com a saída
    progressWidth.value = withDelay(
      160,
      withTiming(100, {
        duration: SPLASH_DURATION_MS - 380,
        easing: Easing.inOut(Easing.cubic),
      })
    );

    // 4. Transição suave de saída antes de redirecionar
    containerOpacity.value = withDelay(
      SPLASH_DURATION_MS - 220,
      withTiming(0, { duration: 220, easing: Easing.in(Easing.ease) })
    );
    containerScale.value = withDelay(
      SPLASH_DURATION_MS - 220,
      withSequence(
        withTiming(1.03, { duration: 220, easing: Easing.in(Easing.ease) })
      )
    );

    let active = true;
    let resolvedRoute: 'onboarding' | 'tabs' = 'onboarding';

    const storagePromise = AsyncStorage.getItem(ONBOARDING_STORAGE_KEY)
      .then((val) => {
        resolvedRoute = val === 'true' ? 'tabs' : 'onboarding';
      })
      .catch(() => {
        resolvedRoute = 'tabs';
      });

    const minDelayPromise = new Promise<void>((resolve) =>
      setTimeout(resolve, SPLASH_DURATION_MS)
    );

    Promise.all([storagePromise, minDelayPromise]).then(() => {
      if (!active) return;
      setTarget(resolvedRoute);
    });

    return () => {
      active = false;
    };
  }, [
    containerOpacity,
    containerScale,
    logoRotate,
    logoScale,
    progressWidth,
    ringOpacity,
    ringScale,
    subtitleOpacity,
    subtitleY,
    titleOpacity,
    titleY,
  ]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
    transform: [{ scale: containerScale.value }],
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: logoScale.value },
      { rotate: `${logoRotate.value}deg` },
    ],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
    transform: [{ translateY: subtitleY.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  if (target === 'onboarding') {
    return <Redirect href={'/onboarding' as Href} />;
  }

  if (target === 'tabs') {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <View
      testID="animated-splash-screen"
      style={{
        flex: 1,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
      }}
    >
      <Animated.View
        style={[
          {
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
          },
          containerStyle,
        ]}
      >
        {/* Ícone com Aura Expansiva Esmeralda */}
        <View
          style={{
            width: 112,
            height: 112,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 20,
          }}
        >
          <Animated.View
            style={[
              {
                position: 'absolute',
                width: 92,
                height: 92,
                borderRadius: 28,
                backgroundColor: '#A7F3D0',
              },
              ringStyle,
            ]}
          />

          <Animated.View
            style={[
              {
                width: 84,
                height: 84,
                borderRadius: 26,
                backgroundColor: '#059669',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#059669',
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.28,
                shadowRadius: 20,
                elevation: 8,
              },
              logoStyle,
            ]}
          >
            <ShoppingBag size={38} color="#FFFFFF" strokeWidth={2.2} />
            <View
              style={{
                position: 'absolute',
                top: -6,
                right: -6,
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: '#FFFFFF',
                borderWidth: 1.5,
                borderColor: '#D1FAE5',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={13} color="#059669" />
            </View>
          </Animated.View>
        </View>

        {/* Marca e Slogan em Cascata */}
        <Animated.View style={[{ alignItems: 'center' }, titleStyle]}>
          <Text
            style={{
              color: '#0F172A',
              fontSize: 28,
              fontFamily: 'SpaceGrotesk_700Bold',
              letterSpacing: -0.5,
            }}
          >
            EconoMarket
          </Text>
        </Animated.View>

        <Animated.View
          style={[{ alignItems: 'center', marginTop: 6 }, subtitleStyle]}
        >
          <Text
            style={{
              color: '#64748B',
              fontSize: 14,
              fontFamily: 'SpaceGrotesk_500Medium',
            }}
          >
            Sua compra inteligente, mês a mês
          </Text>
        </Animated.View>

        {/* Barra Fina de Progresso */}
        <View
          style={{
            width: 148,
            height: 4,
            borderRadius: 999,
            backgroundColor: '#E2E8F0',
            overflow: 'hidden',
            marginTop: 34,
          }}
        >
          <Animated.View
            style={[
              {
                height: '100%',
                borderRadius: 999,
                backgroundColor: '#059669',
              },
              progressStyle,
            ]}
          />
        </View>
      </Animated.View>
    </View>
  );
}
