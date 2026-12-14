// F9 · Market prices
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Badge, Button, Card, Empty, ListGroup, QueryState, Screen, Text } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { choose, confirm, notify } from '@/lib/dialog';
import { dateTime, freshness, shortDate } from '@/lib/format';
import { usePriceAlert, usePrices } from '@/lib/queries';
import { formatINR, useColors } from '@/theme';

export default function MarketPrices() {
  const c = useColors();
  const params = useLocalSearchParams<{ crop?: string }>();
  const [crop, setCrop] = useState(params.crop);
  const q = usePrices(crop);
  const alert = usePriceAlert();
  const d = q.data;
  const best = d?.mandis[0];
  const threshold = best ? Math.ceil(Math.max(...d!.mandis.map((m) => m.modal)) + 1) : null;

  function changeCrop() {
    if (!d?.crops.length) return;
    choose('Choose crop', d.crops.map((k) => ({ label: k.name, onPick: () => setCrop(k.code) })));
  }

  function priceAlert() {
    if (!d?.crop || !threshold) return;
    const name = d.crop.name.toLowerCase();
    confirm('Price alert', `Message me when ${name} crosses ${formatINR(threshold)} / kg at a nearby mandi?`, 'Set alert', () =>
      alert.mutate(
        { crop: d.crop!.code, price: threshold },
        {
          onSuccess: () => notify('Alert set', `We will message you when ${name} crosses ${formatINR(threshold)} / kg.`),
          onError: (e) => notify('Could not set alert', e instanceof ApiError ? e.detail : 'Please try again.'),
        },
      ),
    );
  }

  const diff = d?.best_offer && best ? d.best_offer.net_per_kg - best.net : null;

  return (
    <Screen
      title="Market prices"
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      footer={
        <>
          <Button variant="secondary" style={{ flex: 1 }} title="Price alert" disabled={!threshold} onPress={priceAlert} />
          <Button style={{ flex: 2 }} title="See buyer offers" onPress={() => router.push('/offers')} />
        </>
      }>
      {!d ? <QueryState query={q} /> : null}
      {d && !d.crop ? <Empty title="No mandi prices yet" body="Prices appear here after the daily AGMARKNET import." /> : null}
      {d?.crop ? (
        <>
          <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 }}>
            <Text variant="bodyLarge">{d.crop.name}</Text>
            {d.crops.length > 1 ? (
              <Pressable hitSlop={12} onPress={changeCrop} accessibilityRole="button">
                <Text variant="bodySmall" tone="primary">Change crop</Text>
              </Pressable>
            ) : null}
          </Card>

          <View style={{ backgroundColor: c.successSubtle, borderRadius: 12, padding: 16, gap: 4 }}>
            <Text variant="bodySmall" tone="muted">Best for you after costs</Text>
            {d.best_offer && diff !== null && diff >= 0 ? (
              <>
                <Pressable onPress={() => router.push(`/offer/${d.best_offer!.id}`)}>
                  <Text variant="bodyLarge" tone="primary">{d.best_offer.buyer} offer · {formatINR(d.best_offer.net_per_kg, 2)} / kg net</Text>
                </Pressable>
                <Text variant="bodySmall" tone="muted">{formatINR(diff, 2)} / kg more than selling at {best!.name} mandi yourself.</Text>
              </>
            ) : best ? (
              <>
                <Text variant="bodyLarge" tone="primary">{best.name} mandi · {formatINR(best.net, 2)} / kg net</Text>
                <Text variant="bodySmall" tone="muted">
                  {d.best_offer
                    ? `Your best buyer offer (${d.best_offer.buyer}) pays ${formatINR(d.best_offer.net_per_kg, 2)} / kg after costs. You can send a counter-offer.`
                    : `No open buyer offers for ${d.crop.name.toLowerCase()} yet.`}
                </Text>
              </>
            ) : null}
          </View>

          <Text variant="bodyLarge">Nearby mandis · modal price</Text>
          <ListGroup>
            {d.mandis.map((m) => {
              const fresh = freshness(m.observed_at);
              return (
                <View key={m.market_id} style={{ flexDirection: 'row', padding: 16, gap: 12 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text variant="bodySmall">{m.name}</Text>
                    <Text variant="bodySmall" tone="muted">{m.km !== null ? `${m.km} km · ` : ''}{formatINR(m.modal, 2)} modal</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Text variant="bodySmall">{formatINR(m.net, 2)} net</Text>
                    <Badge label={fresh} tone={fresh === 'Today' ? 'success' : 'warning'} />
                  </View>
                </View>
              );
            })}
          </ListGroup>
          {d.source ? (
            <Text variant="bodySmall" tone="muted">
              Source: {d.source.name}. Observed {shortDate(d.source.observed_at)}, fetched {dateTime(d.source.fetched_at)}. Mandi prices are daily records, not live. Net = price minus your estimated transport and handling.
            </Text>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
