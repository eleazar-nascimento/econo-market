import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Href, Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ShoppingBag } from 'lucide-react-native';
import { ONBOARDING_STORAGE_KEY } from './onboarding';

export default function RootIndex() {
  const [target, setTarget] = useState<'loading' | 'onboarding' | 'tabs'>(
    'loading'
  );
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    let active = true;
    AsyncStorage.getItem(ONBOARDING_STORAGE_KEY)
      .then((val) => {
        if (!active) return;
        setTarget(val === 'true' ? 'tabs' : 'onboarding');
      })
      .catch(() => {
        if (!active) return;
        setTarget('tabs');
      });

    return () => {
      active = false;
    };
  }, [pulse]);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  if (target === 'onboarding') {
    return <Redirect href={'/onboarding' as Href} />;
  }

  if (target === 'tabs') {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
      }}
    >
      <Animated.View
        style={[
          {
            width: 64,
            height: 64,
            borderRadius: 20,
            backgroundColor: '#059669',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#059669',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.25,
            shadowRadius: 16,
            elevation: 6,
          },
          logoStyle,
        ]}
      >
        <ShoppingBag size={30} color="#FFFFFF" />
      </Animated.View>
      <Text
        style={{
          color: '#0F172A',
          fontSize: 18,
          fontFamily: 'SpaceGrotesk_700Bold',
        }}
      >
        EconoMarket
      </Text>
    </View>
  );
}
