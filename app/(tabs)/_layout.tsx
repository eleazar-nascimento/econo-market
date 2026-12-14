import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, LayoutChangeEvent } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { ShoppingBag, ArrowUpDown, QrCode, History } from 'lucide-react-native';
import { triggerSelectionHaptic } from '../../src/utils/haptics';
import {
  MOTION_SPRING,
  MOTION_SPRING_SNAPPY,
} from '../../src/components/motion/MotionPrimitives';

type BottomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

interface AnimatedTabButtonProps {
  label: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  renderIcon: (color: string) => React.ReactNode;
}

function AnimatedTabButton({
  label,
  isFocused,
  onPress,
  onLongPress,
  renderIcon,
}: AnimatedTabButtonProps) {
  const iconScale = useSharedValue(1);

  useEffect(() => {
    if (isFocused) {
      iconScale.value = withSequence(
        withSpring(1.16, MOTION_SPRING_SNAPPY),
        withSpring(1, MOTION_SPRING)
      );
    } else {
      iconScale.value = withSpring(1, MOTION_SPRING);
    }
  }, [isFocused, iconScale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const color = isFocused ? '#059669' : '#64748B';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      onPress={onPress}
      onLongPress={onLongPress}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 6,
        zIndex: 2,
      }}
    >
      <Animated.View style={iconStyle}>{renderIcon(color)}</Animated.View>
      <Text
        numberOfLines={1}
        style={{
          color,
          fontFamily: isFocused
            ? 'SpaceGrotesk_700Bold'
            : 'SpaceGrotesk_500Medium',
          fontSize: 11,
          marginTop: 3,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function AnimatedTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const fallbackInsets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets?.bottom ?? fallbackInsets.bottom, 8);
  const [barWidth, setBarWidth] = useState(0);
  const pillX = useSharedValue(0);

  const tabCount = Math.max(state.routes.length, 1);
  const horizontalInset = 10;
  const usableWidth = Math.max(barWidth - horizontalInset * 2, 0);
  const tabWidth = usableWidth / tabCount;

  useEffect(() => {
    if (tabWidth > 0) {
      pillX.value = withSpring(state.index * tabWidth, {
        damping: 19,
        stiffness: 190,
        mass: 0.85,
      });
    }
  }, [state.index, tabWidth, pillX]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setBarWidth(w);
    const nextTabW = Math.max(w - horizontalInset * 2, 0) / tabCount;
    pillX.value = state.index * nextTabW;
  };

  return (
    <View
      onLayout={handleLayout}
      style={{
        backgroundColor: '#FFFFFF',
        borderTopColor: '#E2E8F0',
        borderTopWidth: 1,
        paddingHorizontal: horizontalInset,
        paddingTop: 6,
        paddingBottom: bottomPadding,
        flexDirection: 'row',
        alignItems: 'center',
        position: 'relative',
        elevation: 6,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      }}
    >
      {/* Cápsula Esmeralda Deslizante */}
      {tabWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: horizontalInset + 4,
              top: 6,
              width: Math.max(tabWidth - 8, 40),
              height: 46,
              borderRadius: 14,
              backgroundColor: '#ECFDF5',
              borderWidth: 1,
              borderColor: '#D1FAE5',
              zIndex: 1,
            },
            pillStyle,
          ]}
        />
      )}

      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.title === 'string' ? options.title : route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            triggerSelectionHaptic();
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        const renderIcon = (color: string) => {
          if (route.name === 'index') {
            return <ShoppingBag size={20} color={color} />;
          }
          if (route.name === 'comparison') {
            return <ArrowUpDown size={20} color={color} />;
          }
          if (route.name === 'scanner') {
            return <QrCode size={20} color={color} />;
          }
          return <History size={20} color={color} />;
        };

        return (
          <AnimatedTabButton
            key={route.key}
            label={label}
            isFocused={isFocused}
            onPress={onPress}
            onLongPress={onLongPress}
            renderIcon={renderIcon}
          />
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Lista' }} />
      <Tabs.Screen name="comparison" options={{ title: 'Comparativo' }} />
      <Tabs.Screen name="scanner" options={{ title: 'Escanear' }} />
      <Tabs.Screen name="history" options={{ title: 'Histórico' }} />
    </Tabs>
  );
}
