// F10 · My farms & crops
import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge, Button, Card, Empty, ListGroup, ListRow, QueryScreen, Screen, Text } from '@/components/ui';
import { harvestBadge, shortDate } from '@/lib/format';
import { useFarms } from '@/lib/queries';
import { formatKg, radius, useColors } from '@/theme';

const unit = (u: string, n: number) => (u === 'acre' ? (n === 1 ? 'acre' : 'acres') : u === 'hectare' ? 'ha' : u);

export default function MyFarms() {
  const c = useColors();
  const q = useFarms();
  if (!q.data) return <QueryScreen query={q} title="My farms" back={false} />;
  const { farms, harvests } = q.data;

  return (
    <Screen title="My farms" back={false} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {farms.map((f) => (
        <Card key={f.id} style={{ gap: 6 }}>
          <Text variant="bodyLarge">{f.name}</Text>
          <Text variant="bodySmall" tone="muted">
            {[`${f.area} ${unit(f.area_unit, f.area)}`, [f.village, f.district].filter(Boolean).join(', '), f.location_pinned ? 'location pinned' : 'location not pinned'].filter(Boolean).join(' · ')}
          </Text>
          {f.crops.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              {f.crops.map((crop) => (
                <View key={crop.id} style={{ backgroundColor: c.successSubtle, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 4 }}>
                  <Text variant="bodySmall" tone="success">{crop.name}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </Card>
      ))}

      <Text variant="bodyLarge">Harvests</Text>
      {harvests.length ? (
        <ListGroup>
          {harvests.map((h) => {
            const b = harvestBadge(h.status);
            return <ListRow key={h.id} label={`${h.crop} · ${formatKg(h.quantity_kg)} · ${shortDate(h.date)}`} right={<Badge label={b.label} tone={b.tone} />} />;
          })}
        </ListGroup>
      ) : (
        <Empty title="No harvests registered" body="Tell us what you will harvest and when. Buyers see it before you cut." />
      )}

      <Button title="+  Register a harvest" onPress={() => router.push('/harvest/new')} />
      <Button variant="secondary" title="+  Add a farm" onPress={() => router.push('/farm/new')} />
    </Screen>
  );
}
