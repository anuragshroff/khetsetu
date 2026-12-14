// F12 · Profile & settings
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, View } from 'react-native';

import { Card, ListGroup, ListRow, QueryScreen, Screen, Text, ToggleRow } from '@/components/ui';
import { languages } from '@/i18n';
import { choose, confirm, notify } from '@/lib/dialog';
import { authApi, tokenStore, type Preferences } from '@/lib/api';
import { useDashboard, usePreferences, useUpdatePreferences } from '@/lib/queries';
import { touchTarget, useColors } from '@/theme';

const showPhone = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');

export default function Profile() {
  const c = useColors();
  const qc = useQueryClient();
  const { i18n } = useTranslation();
  const dash = useDashboard();
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const language = languages.find((l) => l.code === i18n.language)?.label ?? 'English';

  if (!dash.data) return <QueryScreen query={dash} title="Profile" />;
  const farmer = dash.data.farmer;
  const p = prefs.data;
  const set = (key: keyof Preferences) => (value: boolean) =>
    update.mutate({ [key]: value }, { onError: () => notify('Not saved', 'Check your connection and try again.') });

  function pickLanguage() {
    choose(
      'Language',
      languages.map((l) => ({
        label: l.label,
        onPick: () => {
          i18n.changeLanguage(l.code);
          authApi.updateProfile({ preferred_language: l.code }).catch(() => undefined); // SMS and voice follow this too
        },
      })),
    );
  }

  function signOut() {
    confirm(
      'Sign out?',
      'Your harvests and orders stay saved.',
      'Sign out',
      async () => {
        await authApi.logout().catch(() => undefined);
        await tokenStore.clear();
        qc.clear();
        router.replace('/welcome');
      },
      { destructive: true },
    );
  }

  return (
    <Screen title="Profile">
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.successSubtle, alignItems: 'center', justifyContent: 'center' }}>
          <Text tone="success">{farmer.initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyLarge">{farmer.full_name}</Text>
          <Text variant="caption" tone="muted" style={{ fontSize: 12 }}>{showPhone(farmer.phone)} · ID {farmer.farmer_code}</Text>
          {farmer.verification_status !== 'approved' ? <Text variant="caption" tone="warning" style={{ fontSize: 12 }}>Verification pending</Text> : null}
        </View>
      </Card>

      <View style={{ gap: 8 }}>
        <Text variant="bodySmall" tone="muted">Alerts</Text>
        <ListGroup>
          <ToggleRow label="SMS for new offers and pickups" value={p?.sms ?? true} onValueChange={set('sms')} />
          <ToggleRow label="WhatsApp messages" value={p?.whatsapp ?? true} onValueChange={set('whatsapp')} />
          <ToggleRow label="Voice call in my language" value={p?.voice_call ?? false} onValueChange={set('voice_call')} />
        </ListGroup>
      </View>

      <View style={{ gap: 8 }}>
        <Text variant="bodySmall" tone="muted">Account</Text>
        <ListGroup>
          <ListRow label="Language" value={language} chevron onPress={pickLanguage} />
          <ListRow
            label="Bank account"
            value={farmer.bank ? `${farmer.bank}${farmer.payout_verification_status === 'verified' ? '' : ' · checking'}` : 'Add'}
            chevron
            onPress={() => router.push('/payment')}
          />
          <ToggleRow label="Share farm location with matched buyers" value={p?.share_farm_location ?? true} onValueChange={set('share_farm_location')} />
          <ListRow label="Download my data" chevron onPress={() => notify('Download my data', 'We will send a copy of your data by SMS link within 24 hours.')} />
        </ListGroup>
      </View>

      {farmer.field_officer ? (
        <Pressable onPress={() => Linking.openURL(`tel:${farmer.field_officer!.phone.replace(/\s/g, '')}`)} accessibilityRole="button">
          <View style={{ backgroundColor: c.successSubtle, borderRadius: 12, padding: 16, gap: 4 }}>
            <Text variant="bodySmall">Need help? Call your field officer</Text>
            <Text variant="bodySmall" tone="primary">{farmer.field_officer.name} · {showPhone(farmer.field_officer.phone)} · {farmer.field_officer.hours}</Text>
          </View>
        </Pressable>
      ) : null}

      <Pressable onPress={signOut} style={{ minHeight: touchTarget, justifyContent: 'center', alignSelf: 'flex-start' }} accessibilityRole="button">
        <Text variant="bodySmall" tone="danger">Sign out</Text>
      </Pressable>
    </Screen>
  );
}
