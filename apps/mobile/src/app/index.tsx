// S1 → S2 → S3 · Splash. Starts as plain brand green (matches the native splash),
// reveals the mark and tagline, fills the progress bar, then routes on.
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { LogoMark } from '@/components/logo';
import { Text } from '@/components/ui';
import { tokenStore } from '@/lib/api';

const GREEN = '#327B35';

export default function Splash() {
  const reveal = useRef(new Animated.Value(0)).current; // S1 → S2
  const progress = useRef(new Animated.Value(0)).current; // S2 → S3

  useEffect(() => {
    let cancelled = false;
    Animated.sequence([
      Animated.delay(250),
      Animated.timing(reveal, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(progress, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
    ]).start(async () => {
      const token = await tokenStore.get().catch(() => null);
      if (!cancelled) router.replace(token ? '/home' : '/welcome');
    });
    return () => {
      cancelled = true;
    };
  }, [reveal, progress]);

  const lift = reveal.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['40%', '100%'] });

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Animated.View style={[styles.arcs, { opacity: reveal }]} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 390 240" preserveAspectRatio="none">
          <Path d="M-30 240 C 40 60, 140 0, 195 0 C 250 0, 350 60, 420 240" stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={1.5} fill="none" />
          <Path d="M40 240 C 90 120, 150 80, 195 80 C 240 80, 300 120, 350 240" stroke="#FFFFFF" strokeOpacity={0.14} strokeWidth={1.5} fill="none" />
        </Svg>
      </Animated.View>

      <Animated.View style={[styles.center, { opacity: reveal, transform: [{ translateY: lift }] }]}>
        <LogoMark size={96} inverse />
        <Text variant="h1" tone="onPrimary" style={{ marginTop: 24 }}>KhetSetu</Text>
        <Text tone="onPrimary">Sell your harvest before you cut it</Text>
      </Animated.View>

      <Animated.View style={[styles.footer, { opacity: reveal }]}>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel="Loading">
          <Animated.View style={[styles.bar, { width }]} />
        </View>
        <Text variant="caption" tone="onPrimary" style={{ fontSize: 12 }}>Fair prices for farmers · Nashik</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: GREEN },
  arcs: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '28%' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingBottom: 60 },
  footer: { position: 'absolute', bottom: 48, left: 0, right: 0, alignItems: 'center', gap: 14 },
  track: { width: 120, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  bar: { height: 4, borderRadius: 2, backgroundColor: '#FFFFFF' },
});
