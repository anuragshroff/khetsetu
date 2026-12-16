// A2 · Phone number
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Button, Card, Field, Screen, Text } from '@/components/ui';
import { authApi } from '@/lib/api';
import { demoLogin } from '@/lib/demo';
import { notify } from '@/lib/dialog';

/** "98220 41736" while typing; the API gets +919822041736. */
const pretty = (d: string) => (d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d);

export default function Phone() {
  const demo = demoLogin;
  const [digits, setDigits] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = /^[6-9]\d{9}$/.test(digits);

  async function send() {
    setBusy(true);
    try {
      await authApi.sendOtp(`+91${digits}`);
      router.push({ pathname: '/verify', params: { phone: `+91${digits}` } });
    } catch (e) {
      notify('Could not send the code', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="Your phone number" footer={<Button style={{ flex: 1 }} title={busy ? 'Sending…' : 'Send code'} disabled={!valid || busy} onPress={send} />}>
      <Text tone="muted">We send a 6-digit code by SMS to check it is you.</Text>
      <Field
        label="Mobile number"
        placeholder="+91 98220 41736"
        keyboardType="phone-pad"
        autoComplete="tel"
        value={digits ? `+91 ${pretty(digits)}` : ''}
        onChangeText={(t) => setDigits(t.replace(/^\+91/, '').replace(/\D/g, '').slice(0, 10))}
        hint="For offers and payment alerts. Never shared with buyers."
      />
      {demo ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Use demo number ${pretty(demo.phone)}`} onPress={() => setDigits(demo.phone)}>
          <Card tone="info" style={{ padding: 16, gap: 4 }}>
            <Text variant="bodySmall" tone="info">Demo login</Text>
            <Text variant="bodySmall">Tap to use +91 {pretty(demo.phone)}. The code is {demo.code}.</Text>
          </Card>
        </Pressable>
      ) : null}
      <Text variant="bodySmall" tone="muted">By continuing you agree to the KhetSetu Terms and Privacy Policy.</Text>
    </Screen>
  );
}
