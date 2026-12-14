import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { formatCurrencyBRL } from '../../services/pricingService';

const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable);

export const MOTION_SPRING = {
  damping: 18,
  stiffness: 180,
  mass: 0.85,
};

export const MOTION_SPRING_SNAPPY = {
  damping: 16,
  stiffness: 260,
  mass: 0.7,
};

export const LAYOUT_SPRING = LinearTransition.springify()
  .damping(18)
  .stiffness(160);

interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  children: React.ReactNode;
}

/**
 * Botão/Card com micro-interação tátil de mola (60/120fps na UI thread).
 */
export function AnimatedPressable({
  style,
  scaleTo = 0.96,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressableBase
      {...rest}
      onPressIn={(e) => {
        scale.value = withSpring(scaleTo, MOTION_SPRING_SNAPPY);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, MOTION_SPRING_SNAPPY);
        onPressOut?.(e);
      }}
      style={[animatedStyle, style]}
    >
      {children}
    </AnimatedPressableBase>
  );
}

interface ScreenTransitionProps {
  children: React.ReactNode;
  transitionKey?: string | number;
  style?: StyleProp<ViewStyle>;
  offsetY?: number;
  duration?: number;
}

/**
 * Transição suave de entrada de tela ou troca de contexto (mês/aba).
 */
export function ScreenTransition({
  children,
  transitionKey,
  style,
  offsetY = 12,
  duration = 280,
}: ScreenTransitionProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(offsetY);

  useEffect(() => {
    opacity.value = 0;
    translateY.value = offsetY;
    opacity.value = withTiming(1, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
    translateY.value = withSpring(0, {
      damping: 20,
      stiffness: 170,
      mass: 0.85,
    });
  }, [transitionKey, offsetY, duration, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}

interface StaggeredRevealProps {
  children: React.ReactNode;
  index?: number;
  delayStep?: number;
  maxDelay?: number;
  style?: StyleProp<ViewStyle>;
  direction?: 'down' | 'up';
}

/**
 * Entrada em cascata para cards e itens de lista/cupom fiscal.
 */
export function StaggeredReveal({
  children,
  index = 0,
  delayStep = 45,
  maxDelay = 320,
  style,
  direction = 'down',
}: StaggeredRevealProps) {
  const delay = Math.min(index * delayStep, maxDelay);
  const entering =
    direction === 'down'
      ? FadeInDown.delay(delay).duration(280).springify().damping(18)
      : FadeInUp.delay(delay).duration(280).springify().damping(18);

  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}

interface AnimatedCurrencyProps extends Omit<TextProps, 'children'> {
  value: number;
  prefix?: string;
  duration?: number;
  style?: StyleProp<TextStyle>;
}

/**
 * Contador numérico animado (rolling count-up) formatado em Reais (BRL).
 * Suaviza transições de totais no board comparativo e cartões de economia.
 */
export function AnimatedCurrency({
  value,
  prefix = '',
  duration = 480,
  style,
  ...textProps
}: AnimatedCurrencyProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = prevValueRef.current;
    const targetVal = Number.isFinite(value) ? value : 0;

    if (Math.abs(targetVal - startVal) < 0.005) {
      setDisplayValue(targetVal);
      prevValueRef.current = targetVal;
      return;
    }

    const startTime = Date.now();

    const step = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (targetVal - startVal) * eased;
      setDisplayValue(current);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        setDisplayValue(targetVal);
        prevValueRef.current = targetVal;
      }
    };

    frameRef.current = requestAnimationFrame(step);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
      prevValueRef.current = targetVal;
    };
  }, [value, duration]);

  return (
    <Text {...textProps} style={style}>
      {prefix}
      {formatCurrencyBRL(displayValue)}
    </Text>
  );
}

interface AnimatedProgressBarProps {
  progress: number; // 0 to 100
  height?: number;
  trackColor?: string;
  fillColor?: string;
  completedColor?: string;
}

/**
 * Barra de progresso elástica com física de mola e destaque sutil ao atingir 100%.
 */
export function AnimatedProgressBar({
  progress,
  height = 9,
  trackColor = '#F1F5F9',
  fillColor = '#059669',
  completedColor = '#10B981',
}: AnimatedProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, progress));
  const widthPercent = useSharedValue(0);
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    widthPercent.value = withSpring(clamped, {
      damping: 18,
      stiffness: 135,
      mass: 0.9,
    });

    if (clamped >= 100) {
      pulseScale.value = withSequence(
        withTiming(1.03, { duration: 150 }),
        withSpring(1, MOTION_SPRING)
      );
    }
  }, [clamped, widthPercent, pulseScale]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthPercent.value}%`,
    backgroundColor: clamped >= 100 ? completedColor : fillColor,
  }));

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: pulseScale.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: '100%',
          height,
          backgroundColor: trackColor,
          borderRadius: 999,
          overflow: 'hidden',
        },
        containerStyle,
      ]}
    >
      <Animated.View
        style={[
          {
            height: '100%',
            borderRadius: 999,
          },
          fillStyle,
        ]}
      />
    </Animated.View>
  );
}

interface AnimatedChartBarProps {
  targetHeight: number;
  delay?: number;
  color: string;
  isSelected?: boolean;
  width?: number;
}

/**
 * Barra de gráfico vertical que cresce suavemente da base com atraso escalonado.
 */
export function AnimatedChartBar({
  targetHeight,
  delay = 0,
  color,
  isSelected = false,
  width = 30,
}: AnimatedChartBarProps) {
  const heightVal = useSharedValue(6);
  const scaleX = useSharedValue(1);

  useEffect(() => {
    heightVal.value = withDelay(
      delay,
      withSpring(Math.max(targetHeight, 10), {
        damping: 16,
        stiffness: 140,
        mass: 0.85,
      })
    );
  }, [targetHeight, delay, heightVal]);

  useEffect(() => {
    scaleX.value = withSpring(isSelected ? 1.08 : 1, MOTION_SPRING_SNAPPY);
  }, [isSelected, scaleX]);

  const barStyle = useAnimatedStyle(() => ({
    height: heightVal.value,
    transform: [{ scaleX: scaleX.value }],
  }));

  return (
    <View
      style={{
        width,
        alignItems: 'center',
        justifyContent: 'flex-end',
      }}
    >
      <Animated.View
        style={[
          {
            width,
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
            borderBottomLeftRadius: 4,
            borderBottomRightRadius: 4,
            backgroundColor: color,
          },
          barStyle,
        ]}
      />
    </View>
  );
}
