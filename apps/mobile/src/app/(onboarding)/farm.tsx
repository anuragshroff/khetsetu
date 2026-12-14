// A5 · Your farm (step 2 of 3)
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, Field, Screen, StepProgress, Text } from '@/components/ui';
import { onboardingDraft } from '@/lib/onboarding';
import { useCrops, useHubs } from '@/lib/queries';

export default function Farm() {
  const crops = useCrops();
  const hubs = useHubs();
  const [acres, setAcres] = useState(onboardingDraft.farm_area_acres ? String(onboardingDraft.farm_area_acres) : '');
  const [picked, setPicked] = useState<string[]>(onboardingDraft.crops ?? []);
  const [hubId, setHubId] = useState<string | null | undefined>(onboardingDraft.collection_hub_id);
  const area = Number(acres.replace(',', '.'));
  const hub = hubId === undefined ? hubs.data?.[0]?.id ?? null : hubId;

  const toggle = (c: string) => setPicked((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));

  function next() {
    Object.assign(onboardingDraft, { farm_area_acres: area, crops: picked, collection_hub_id: hub });
    router.push('/payment');
  }

  return (
    <Screen title="Your farm" footer={<Button style={{ flex: 1 }} title="Continue" disabled={!(area > 0) || picked.length === 0} onPress={next} />}>
      <StepProgress step={2} />
      <Text tone="muted">Tell us what you grow. We show you buyers for these crops first.</Text>
      <Field label="Farm size (acres)" placeholder="3.5" keyboardType="decimal-pad" value={acres} onChangeText={setAcres} hint="Include land you lease" />
      <View style={{ gap: 8 }}>
        <Text variant="label">Crops you grow</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(crops.data ?? []).map((c) => <Chip key={c.id} fill={false} label={c.name} selected={picked.includes(c.name)} onPress={() => toggle(c.name)} />)}
        </View>
        {crops.isError ? <Text variant="caption" tone="danger">Could not load crops. Check your connection.</Text> : null}
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="label">Nearest collection hub</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(hubs.data ?? []).map((h) => <Chip key={h.id} fill={false} label={h.name} selected={hub === h.id} onPress={() => setHubId(h.id)} />)}
          <Chip fill={false} label="Farm-gate pickup" selected={hub === null} onPress={() => setHubId(null)} />
        </View>
        <Text variant="caption" tone="muted">You can choose farm-gate pickup per order</Text>
      </View>
    </Screen>
  );
}
