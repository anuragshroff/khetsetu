// F8 · Counter-offer
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, DateField, Field, QueryScreen, Screen, Text } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { notify } from '@/lib/dialog';
import { gradeLabel, isoDay, openFor, shortDate } from '@/lib/format';
import { useCounterOffer, useOffer, usePrices } from '@/lib/queries';
import { formatINR, useColors } from '@/theme';

export default function CounterOffer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useOffer(id);
  if (!q.data) return <QueryScreen query={q} title="Counter-offer" />;
  return <CounterForm offer={q.data} />;
}

function CounterForm({ offer }: { offer: NonNullable<ReturnType<typeof useOffer>['data']> }) {
  const c = useColors();
  const send = useCounterOffer(offer.id);
  const prices = usePrices(offer.crop.code);
  const today = isoDay(new Date());
  const [price, setPrice] = useState((Math.ceil(offer.price_per_kg * 1.08 * 2) / 2).toFixed(2));
  const [qty, setQty] = useState(String(offer.quantity_kg));
  const [pickup, setPickup] = useState(offer.pickup_date && offer.pickup_date >= today ? offer.pickup_date : today);

  const p = Number(price.replace(',', '.'));
  const qn = Number(qty);
  const valid = p > 0 && qn > 0;
  // Costs scale with quantity on our side too; this preview keeps them fixed, like the buyer's quote.
  const costs = offer.total_costs;
  const net = valid ? p * qn - costs : 0;
  const costNote = offer.costs.map((k) => `${k.label.split(' ')[0].toLowerCase()} ${formatINR(k.amount)}`).join(', ');
  const nearest = prices.data?.mandis.slice().sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9))[0];
  const left = openFor(offer.expires_at);

  function submit() {
    send.mutate(
      { price_per_kg: p, quantity_kg: qn, pickup_date: pickup },
      {
        onSuccess: () => notify('Counter-offer sent', `${offer.buyer.short} usually replies within a few hours. We will notify you.`, () => router.back()),
        onError: (e) => notify('Could not send', e instanceof ApiError ? e.detail : 'Please try again.'),
      },
    );
  }

  return (
    <Screen
      title="Counter-offer"
      footer={
        <>
          <Button variant="secondary" style={{ flex: 1 }} title="Cancel" onPress={() => router.back()} />
          <Button style={{ flex: 2 }} title={send.isPending ? 'Sending…' : 'Send counter-offer'} disabled={!valid || send.isPending} onPress={submit} />
        </>
      }>
      <Card style={{ gap: 4 }}>
        <Text variant="bodySmall" tone="muted">{offer.buyer.short} offers</Text>
        <Text variant="bodyLarge">{formatINR(offer.price_per_kg, 2)} / kg for {offer.quantity_kg} kg {offer.crop.name.toLowerCase()}</Text>
        <Text variant="bodySmall" tone="muted">
          {[gradeLabel(offer.grade), offer.pickup_date ? `pickup ${shortDate(offer.pickup_date)}` : null, left ? `offer open for ${left}` : null].filter(Boolean).join(' · ')}
        </Text>
      </Card>
      <Field
        label="Your price (₹ / kg)"
        keyboardType="decimal-pad"
        value={price}
        onChangeText={setPrice}
        hint={nearest ? `${nearest.name} mandi modal price was ${formatINR(nearest.modal, 2)} on ${shortDate(nearest.observed_at)}` : undefined}
      />
      <Field label="Quantity (kg)" keyboardType="number-pad" value={qty} onChangeText={(t) => setQty(t.replace(/\D/g, ''))} hint={`You registered ${offer.quantity_kg} kg for this harvest`} />
      <DateField label="Earliest pickup" value={pickup} onChange={setPickup} min={today} hint={offer.pickup_date ? `The buyer asked for ${shortDate(offer.pickup_date)}` : undefined} />
      {valid ? (
        <View style={{ backgroundColor: c.successSubtle, borderRadius: 12, padding: 16, gap: 6 }}>
          <Text variant="bodySmall" tone="muted">If they accept, you take home</Text>
          <Text variant="h2" tone="primary">{formatINR(net)} · {formatINR(net / qn, 2)} / kg</Text>
          <Text variant="bodySmall" tone="muted">Estimate after {costNote}. Not a guaranteed price.</Text>
        </View>
      ) : null}
    </Screen>
  );
}
