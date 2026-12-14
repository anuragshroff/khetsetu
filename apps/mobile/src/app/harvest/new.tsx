// F2 · Register harvest
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Note } from '@/components/money';
import { Button, Chip, DateField, Empty, Field, QueryScreen, Screen, Text } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { notify } from '@/lib/dialog';
import { isoDay, shortDate } from '@/lib/format';
import { useAddForecast, useCrops, useDemandHint, useFarms, useHubs } from '@/lib/queries';

const grades = [
  { value: 'A', label: 'Grade A' },
  { value: 'B', label: 'Grade B' },
  { value: 'mixed', label: 'Mixed' },
] as const;

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoDay(d);
};

export default function RegisterHarvest() {
  const farms = useFarms();
  const crops = useCrops();
  const hubs = useHubs();
  const add = useAddForecast();

  const [farmId, setFarmId] = useState<string>();
  const [cropId, setCropId] = useState<string>();
  const [qty, setQty] = useState('');
  const [ready, setReady] = useState(inDays(7));
  const [hubId, setHubId] = useState<string | null | undefined>(undefined); // null = farm gate
  const [grade, setGrade] = useState<(typeof grades)[number]['value']>('A');

  const farmList = farms.data?.farms ?? [];
  const farm = farmList.find((f) => f.id === farmId) ?? farmList[0];
  // Crops grown on this farm first, then the rest of the catalogue.
  const cropList = useMemo(() => {
    const all = crops.data ?? [];
    const grown = new Set(farm?.crops.map((c) => c.id));
    return [...all.filter((c) => grown.has(c.id)), ...all.filter((c) => !grown.has(c.id))];
  }, [crops.data, farm]);
  const crop = cropList.find((c) => c.id === cropId) ?? cropList[0];
  const sown = farm?.crops.find((c) => c.id === crop?.id);
  const defaultHub = farms.data?.collection_hub?.id ?? hubs.data?.[0]?.id ?? null;
  const pickupHub = hubId === undefined ? defaultHub : hubId;
  const hint = useDemandHint(crop?.id, ready);

  useEffect(() => setCropId(undefined), [farmId]);

  if (!farms.data || !crops.data) return <QueryScreen query={!farms.data ? farms : crops} title="Register your harvest" />;
  if (!farm)
    return (
      <Screen title="Register your harvest">
        <Empty title="Add a farm first" body="Harvests belong to a farm so buyers know where pickup is." action={<Button title="+ Add a farm" onPress={() => router.replace('/farm/new')} />} />
      </Screen>
    );

  const quantity = Number(qty);
  const valid = quantity > 0 && !!crop;

  function submit() {
    add.mutate(
      { farm_id: farm!.id, crop_id: crop!.id, expected_quantity: quantity, quantity_unit: 'kg', expected_harvest_date: ready, estimated_quality: grade, collection_hub_id: pickupHub },
      {
        onSuccess: () => notify('Harvest registered', `We will match your ${quantity} kg ${crop!.name.toLowerCase()} with buyers and message you when an offer comes in.`, () => router.replace('/harvests')),
        onError: (e) => notify('Could not register', e instanceof ApiError ? e.detail : 'Please try again.'),
      },
    );
  }

  return (
    <Screen
      title="Register your harvest"
      footer={<Button style={{ flex: 1 }} title={add.isPending ? 'Saving…' : 'Register harvest'} disabled={!valid || add.isPending} onPress={submit} />}>
      <Text tone="muted" style={{ marginTop: -8 }}>Tell us what you will harvest. We find buyers before you cut.</Text>

      {farmList.length > 1 ? (
        <View style={{ gap: 8 }}>
          <Text variant="label">Farm</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {farmList.map((f) => <Chip key={f.id} fill={false} label={f.name} selected={f.id === farm.id} onPress={() => setFarmId(f.id)} />)}
          </View>
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text variant="label">Crop</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {cropList.slice(0, 8).map((c) => <Chip key={c.id} fill={false} label={c.name} selected={c.id === crop?.id} onPress={() => setCropId(c.id)} />)}
        </View>
        {sown?.sown_on ? <Text variant="caption" tone="muted">Sown {shortDate(sown.sown_on)}{sown.area ? ` on ${sown.area} acre` : ''}</Text> : null}
      </View>

      <Field label="Expected quantity (kg)" value={qty} placeholder="300" onChangeText={(t) => setQty(t.replace(/\D/g, ''))} keyboardType="number-pad" hint="A rough estimate is fine. You can update it later." />
      <DateField label="Ready from" value={ready} onChange={setReady} min={isoDay(new Date())} hint="Available for 5 days after this date. Hold an arrow to move a week." />

      <View style={{ gap: 8 }}>
        <Text variant="label">Pickup point</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(hubs.data ?? []).map((h) => <Chip key={h.id} fill={false} label={h.name} selected={pickupHub === h.id} onPress={() => setHubId(h.id)} />)}
          <Chip fill={false} label="Farm gate" selected={pickupHub === null} onPress={() => setHubId(null)} />
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text variant="label">Expected quality</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {grades.map((g) => <Chip key={g.value} label={g.label} selected={grade === g.value} onPress={() => setGrade(g.value)} />)}
        </View>
      </View>

      {hint.data && hint.data.buyers > 0 && crop ? (
        <Note tone="info">{`${hint.data.buyers} ${hint.data.buyers === 1 ? 'buyer already needs' : 'buyers already need'} ${crop.name.toLowerCase()} around this date. Smaller lots are pooled with your neighbours.`}</Note>
      ) : null}
    </Screen>
  );
}
