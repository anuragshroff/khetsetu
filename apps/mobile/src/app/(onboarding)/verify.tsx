// A3 · Verify code
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, OtpInput, Screen, Text } from '@/components/ui';
import { authApi, tokenStore } from '@/lib/api';
import { demoLogin } from '@/lib/demo';
import { notify } from '@/lib/dialog';

const RESEND_AFTER = 30;
const show = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');

export default function Verify() {
  const { phone = '' } = useLocalSearchParams<{ phone: string }>();
  const demo = demoLogin;
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(RESEND_AFTER);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  async function verify() {
    setBusy(true);
    try {
      const { token, user } = await authApi.verifyOtp(phone, code);
      await tokenStore.set(token);
      router.replace(user.farmer_profile ? '/home' : '/about');
    } catch (e) {
      notify('That code did not work', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    await authApi.sendOtp(phone).catch(() => undefined);
    setLeft(RESEND_AFTER);
  }

  return (
    <Screen title="Enter the code" footer={<Button style={{ flex: 1 }} title={busy ? 'Checking…' : 'Verify'} disabled={code.length !== 6 || busy} onPress={verify} />}>
      <Text tone="muted">We sent a 6-digit code to {show(phone)}.</Text>
      <OtpInput value={code} onChange={setCode} />
      {demo ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Fill demo code ${demo.code}`} onPress={() => setCode(demo.code)}>
          <Text variant="bodySmall" tone="info">Demo numbers use code {demo.code}. Tap to fill it.</Text>
        </Pressable>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Text variant="bodySmall" tone="muted">Did not get it?</Text>
        {left > 0 ? (
          <Text variant="bodySmall" tone="primary">Resend in 0:{String(left).padStart(2, '0')}</Text>
        ) : (
          <Pressable onPress={resend}><Text variant="bodySmall" tone="primary">Resend code</Text></Pressable>
        )}
      </View>
      <Pressable onPress={() => router.back()}>
        <Text variant="bodySmall" tone="muted">Wrong number? Go back and change it.</Text>
      </Pressable>
    </Screen>
  );
}
