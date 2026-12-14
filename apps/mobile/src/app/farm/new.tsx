// F10 → Add a farm
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, Field, QueryScreen, Screen, Text } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { notify } from '@/lib/dialog';
import { useAddFarm, useCrops } from '@/lib/queries';

export default function AddFarm() {
  const crops = useCrops();
  const add = useAddFarm();
  const [name, setName] = useState('');
  const [gat, setGat] = useState('');
  const [acres, setAcres] = useState('');
  const [village, setVillage] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const area = Number(acres.replace(',', '.'));

  if (!crops.data) return <QueryScreen query={crops} title="Add a farm" />;
  const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  function submit() {
    add.mutate(
      { name: name.trim() || (gat ? `Gat ${gat}` : 'New farm'), survey_number: gat || undefined, area, area_unit: 'acre', village: village.trim() || undefined, crop_ids: picked },
      {
        onSuccess: () => router.back(),
        onError: (e) => notify('Could not add farm', e instanceof ApiError ? e.detail : 'Please try again.'),
      },
    );
  }

  return (
    <Screen title="Add a farm" footer={<Button style={{ flex: 1 }} title={add.isPending ? 'Saving…' : 'Save farm'} disabled={!(area > 0) || add.isPending} onPress={submit} />}>
      <Field label="Farm name" placeholder="Canal field" value={name} onChangeText={setName} />
      <Field label="Gat / survey number" placeholder="219" value={gat} onChangeText={setGat} hint="Optional. Printed on your 7/12 extract." />
      <Field label="Size (acres)" placeholder="1.2" keyboardType="decimal-pad" value={acres} onChangeText={setAcres} />
      <Field label="Village" placeholder="Same as your profile" value={village} onChangeText={setVillage} />
      <View style={{ gap: 8 }}>
        <Text variant="label">Crops on this farm</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {crops.data.map((c) => <Chip key={c.id} fill={false} label={c.name} selected={picked.includes(c.id)} onPress={() => toggle(c.id)} />)}
        </View>
      </View>
    </Screen>
  );
}
