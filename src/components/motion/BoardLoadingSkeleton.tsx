import React, { useEffect } from 'react';
import { View, Text, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Sparkles } from 'lucide-react-native';

interface ShimmerBlockProps {
  width: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

function ShimmerBlock({
  width,
  height,
  borderRadius = 10,
  style,
}: ShimmerBlockProps) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.95, {
          duration: 650,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(0.45, {
          duration: 650,
          easing: Easing.inOut(Easing.ease),
        })
      ),
      -1,
      false
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#E2E8F0',
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

interface BoardLoadingSkeletonProps {
  message?: string;
}

/**
 * "Boardzinho" animado de carregamento (Skeleton Shimmer acetinado)
 * exibido durante a hidratação inicial do painel ou transição pós-onboarding.
 */
export function BoardLoadingSkeleton({
  message = 'Organizando seu painel de economia...',
}: BoardLoadingSkeletonProps) {
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(240)}
      style={{ paddingTop: 4 }}
    >
      {/* Pílula amigável de status */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'center',
          backgroundColor: '#ECFDF5',
          borderWidth: 1,
          borderColor: '#A7F3D0',
          paddingHorizontal: 14,
          paddingVertical: 6,
          borderRadius: 999,
          marginBottom: 14,
          gap: 6,
        }}
      >
        <Sparkles size={13} color="#059669" />
        <Text
          style={{
            color: '#047857',
            fontSize: 12,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}
        >
          {message}
        </Text>
      </View>

      {/* Skeleton do Board Comparativo Mensal */}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          borderRadius: 18,
          padding: 14,
          marginBottom: 14,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ShimmerBlock width={30} height={30} borderRadius={10} />
            <ShimmerBlock width={132} height={16} borderRadius={8} />
          </View>
          <ShimmerBlock width={104} height={22} borderRadius={999} />
        </View>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: '#F1F5F9',
            gap: 12,
          }}
        >
          <View style={{ flex: 1, gap: 6 }}>
            <ShimmerBlock width="70%" height={10} borderRadius={6} />
            <ShimmerBlock width="90%" height={18} borderRadius={8} />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <ShimmerBlock width="70%" height={10} borderRadius={6} />
            <ShimmerBlock width="85%" height={18} borderRadius={8} />
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end', gap: 6 }}>
            <ShimmerBlock width="65%" height={10} borderRadius={6} />
            <ShimmerBlock width="80%" height={18} borderRadius={8} />
          </View>
        </View>
      </View>

      {/* Skeleton da Barra de Carrinho */}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          borderRadius: 16,
          padding: 14,
          marginBottom: 18,
          gap: 10,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <ShimmerBlock width={130} height={14} borderRadius={7} />
          <ShimmerBlock width={86} height={14} borderRadius={7} />
        </View>
        <ShimmerBlock width="100%" height={9} borderRadius={999} />
      </View>

      {/* Skeleton dos 3 primeiros cards de produtos */}
      {[0, 1, 2].map((idx) => (
        <View
          key={idx}
          style={{
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: '#E2E8F0',
            borderRadius: 16,
            padding: 14,
            marginBottom: 10,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 }}>
            <ShimmerBlock width={26} height={26} borderRadius={8} />
            <View style={{ flex: 1, gap: 6 }}>
              <ShimmerBlock width="72%" height={15} borderRadius={7} />
              <ShimmerBlock width="48%" height={12} borderRadius={6} />
            </View>
          </View>
          <ShimmerBlock width={68} height={18} borderRadius={8} />
        </View>
      ))}
    </Animated.View>
  );
}
