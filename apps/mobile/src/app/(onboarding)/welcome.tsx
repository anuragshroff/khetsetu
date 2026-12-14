// A1 · Welcome — the language picker shows each language in its own script
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { LogoMark } from '@/components/logo';
import { Button, Chip, Screen, Text } from '@/components/ui';
import { languages } from '@/i18n';
import { touchTarget, useColors } from '@/theme';

const promises = ['Price fixed before harvest', 'Truck shared with your neighbours', 'Paid to your bank within 24 hours'];

export default function Welcome() {
  const c = useColors();
  const { i18n } = useTranslation();
  return (
    <Screen
      footer={
        <View style={{ flex: 1, gap: 8 }}>
          <Button title="Continue with phone number" onPress={() => router.push('/phone')} />
          <Pressable onPress={() => router.push('/phone')} style={{ minHeight: touchTarget, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="bodySmall" tone="primary">I already have an account</Text>
          </Pressable>
        </View>
      }>
      <View style={{ marginTop: 24 }}>
        <LogoMark size={64} />
      </View>
      <Text variant="display">Sell your crop before you harvest it</Text>
      <Text tone="muted">Buyers book your harvest early at a fixed price. You see what you take home after every cost.</Text>
      <View style={{ gap: 14 }}>
        {promises.map((p) => (
          <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.successSubtle, alignItems: 'center', justifyContent: 'center' }}>
              <Check size={14} strokeWidth={2} color={c.primary} />
            </View>
            <Text>{p}</Text>
          </View>
        ))}
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="label">Choose your language</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {languages.map((l) => (
            <Chip key={l.code} label={l.label} selected={i18n.language === l.code} onPress={() => i18n.changeLanguage(l.code)} />
          ))}
        </View>
      </View>
    </Screen>
  );
}
