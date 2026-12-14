// F7 · Buyer opportunities
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Badge, Button, Card, Empty, Pill, QueryState, Screen, Text } from '@/components/ui';
import { shortDate } from '@/lib/format';
import { useOffers } from '@/lib/queries';
import { formatINR, formatKg } from '@/theme';

type Filter = 'all' | 'confirmed' | 'provisional';

export default function Offers() {
  const [filter, setFilter] = useState<Filter>('all');
  const q = useOffers();
  const offers = q.data ?? [];
  const shown = offers.filter((o) => filter === 'all' || (filter === 'provisional') === o.provisional);

  return (
    <Screen title="Buyer offers" back={false} refreshing={q.isRefetching} onRefresh={q.refetch}>
      <Text tone="muted" style={{ marginTop: -8 }}>Matched to the harvests you registered. Nothing is sold until you and the buyer both confirm.</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Pill label={`All (${offers.length})`} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Pill label="Confirmed demand" selected={filter === 'confirmed'} onPress={() => setFilter('confirmed')} />
        <Pill label="Provisional" selected={filter === 'provisional'} onPress={() => setFilter('provisional')} />
      </View>

      {!q.data ? <QueryState query={q} /> : null}
      {q.data && shown.length === 0 ? (
        <Empty
          title={offers.length ? 'Nothing in this filter' : 'No offers right now'}
          body="New offers arrive as buyers post requirements near you. Registering harvests early gets you matched first."
          action={<Button variant="secondary" title="+ Register a harvest" onPress={() => router.push('/harvest/new')} />}
        />
      ) : null}

      {shown.map((o) => {
        const detail = o.provisional
          ? `${o.buyer.name}${o.buyer.city ? `, ${o.buyer.city}` : ''} · based on your forecast for ${shortDate(o.pickup_date)}`
          : [`${o.buyer.name}${o.buyer.city ? `, ${o.buyer.city}` : ''}`, o.pickup_date ? `pickup ${shortDate(o.pickup_date)}${o.pickup_point ? ` from ${o.pickup_point.replace(/ collection hub$/i, ' hub')}` : ''}` : null].filter(Boolean).join(' · ');
        return (
          <Pressable key={o.id} onPress={() => router.push(`/offer/${o.id}`)} accessibilityRole="button">
            <Card style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text variant="bodyLarge">{o.crop.name} · {formatKg(o.quantity_kg)}</Text>
                <Badge label={o.status === 'negotiating' ? 'Counter sent' : o.provisional ? 'Provisional' : 'Confirmed demand'} tone={o.status === 'negotiating' ? 'info' : o.provisional ? 'warning' : 'success'} />
              </View>
              <Text variant="bodySmall" tone="muted">{detail}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <Text variant="h2" tone={o.provisional ? 'default' : 'primary'}>{o.provisional ? '≈ ' : ''}{formatINR(o.net)}</Text>
                <Text variant="bodySmall" tone="muted">{o.provisional ? 'estimate' : 'you take home'} · {formatINR(o.net_per_kg, 2)} / kg</Text>
              </View>
              <Text variant="bodySmall" tone="primary">See offer and costs →</Text>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
