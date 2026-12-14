// F3 · Offer & net return
import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { Pressable, View } from 'react-native';

import { CostBreakdown, Note } from '@/components/money';
import { Badge, Button, Card, QueryScreen, Screen, Text } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { confirm, notify } from '@/lib/dialog';
import { gradeLabel, openFor, shortDate } from '@/lib/format';
import { useAcceptOffer, useOffer, useRejectOffer } from '@/lib/queries';
import { formatINR, formatKg, radius, useColors } from '@/theme';

export default function OfferDetail() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useOffer(id);
  const accept = useAcceptOffer();
  const reject = useRejectOffer();
  // One key per visit: a double tap or a retry after a dropped connection opens one order, not two.
  const idempotencyKey = useRef(`${id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`).current;

  if (!q.data) return <QueryScreen query={q} title="Offer" />;
  const o = q.data;
  const open = ['suggested', 'viewed', 'negotiating'].includes(o.status);
  const left = openFor(o.expires_at);
  const mandiDiff = o.mandi ? o.net - o.mandi.amount : 0;
  const counter = o.my_response?.action === 'counter' ? o.my_response : null;

  function confirmAccept() {
    confirm(
      'Lock this price?',
      `${formatINR(o.price_per_kg, 2)} / kg for ${formatKg(o.quantity_kg)}. ${o.buyer.name} must also confirm.`,
      'Accept',
      () =>
        accept.mutate(
          { id: o.id, key: idempotencyKey },
          {
            onSuccess: (r) => notify('Offer accepted', `Order ${r.order_number} is waiting for ${o.buyer.short} to confirm. We will message you.`, () => router.replace('/orders')),
            onError: (e) => notify('Could not accept', e instanceof ApiError ? e.detail : 'Please try again.'),
          },
        ),
      { cancel: 'Not yet' },
    );
  }

  function confirmReject() {
    confirm(
      'Decline this offer?',
      `${o.buyer.short} will be told you are not selling at this price.`,
      'Decline',
      () => reject.mutate(o.id, { onSuccess: () => router.back(), onError: (e) => notify('Could not decline', e instanceof ApiError ? e.detail : 'Please try again.') }),
      { cancel: 'Keep it', destructive: true },
    );
  }

  return (
    <Screen
      title={`Offer from ${o.buyer.short}`}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      footer={
        open ? (
          <>
            <Button variant="secondary" style={{ flex: 1 }} title="Counter-offer" onPress={() => router.push(`/offer/${o.id}/counter`)} />
            <Button style={{ flex: 1.6 }} title={accept.isPending ? 'Accepting…' : 'Accept & lock price'} disabled={accept.isPending} onPress={confirmAccept} />
          </>
        ) : undefined
      }>
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="bodySmall" tone="muted">{o.provisional ? 'Estimated take home' : 'You take home'}</Text>
          <Badge label={o.provisional ? 'Provisional' : 'Confirmed demand'} tone={o.provisional ? 'warning' : 'success'} />
        </View>
        <Text variant="display" tone="primary">{o.provisional ? '≈ ' : ''}{formatINR(o.net)}</Text>
        <Text variant="bodySmall">
          {formatINR(o.net_per_kg, 2)} per kg for {formatKg(o.quantity_kg)} {o.crop.name.toLowerCase()}{o.grade ? `, ${gradeLabel(o.grade)}` : ''}
        </Text>
        {o.mandi ? (
          <Pressable onPress={() => router.push(`/prices?crop=${o.crop.code}`)} style={{ backgroundColor: mandiDiff >= 0 ? c.successSubtle : c.warningSubtle, borderRadius: radius.m, padding: 12 }}>
            <Text variant="caption" tone={mandiDiff >= 0 ? 'success' : 'warning'} style={{ fontSize: 12, lineHeight: 18 }}>
              {mandiDiff >= 0
                ? `${formatINR(mandiDiff)} more than selling at ${o.mandi.market} after costs (est. ${formatINR(o.mandi.amount)})`
                : `Selling at ${o.mandi.market} yourself may pay about ${formatINR(-mandiDiff)} more after costs (est. ${formatINR(o.mandi.amount)}). Compare prices →`}
            </Text>
          </Pressable>
        ) : null}
      </Card>

      {counter ? (
        <Note tone="info">{`You asked ${formatINR(counter.price_per_kg ?? 0, 2)} / kg for ${formatKg(counter.quantity_kg ?? o.quantity_kg)}${counter.pickup_date ? `, pickup ${shortDate(counter.pickup_date)}` : ''}. Waiting for ${o.buyer.short} to reply.`}</Note>
      ) : null}

      <Card>
        <CostBreakdown
          title="How we worked it out"
          grossLabel={`${formatKg(o.quantity_kg)} × ${formatINR(o.price_per_kg, 2)}`}
          gross={o.gross}
          costs={o.costs}
          totalLabel="Net return"
          total={o.net}
        />
        <Text variant="caption" tone="muted" style={{ marginTop: 12 }}>Estimate, not a guaranteed earning. The final amount follows the weight and grade checked at pickup.</Text>
      </Card>

      <Card style={{ gap: 6 }}>
        <Text variant="bodySmall" tone="muted">Details</Text>
        <Text variant="bodySmall">
          {[o.buyer.name + (o.buyer.city ? `, ${o.buyer.city}` : ''), o.buyer.verified ? 'verified buyer' : 'verification pending'].join(' · ')}
        </Text>
        <Text variant="bodySmall">
          {[o.pickup_date ? `Pickup ${shortDate(o.pickup_date)}` : null, o.pickup_point ?? 'farm gate', o.deliver_by ? `deliver by ${shortDate(o.deliver_by)}` : null].filter(Boolean).join(' · ')}
        </Text>
        <Text variant="bodySmall">{[o.payment_terms ? `Payment ${o.payment_terms}` : null, o.distance_km ? `${Math.round(o.distance_km)} km away` : null, left && open ? `open for ${left}` : null].filter(Boolean).join(' · ')}</Text>
      </Card>

      {open ? (
        <Pressable onPress={confirmReject} accessibilityRole="button" style={{ alignSelf: 'center', padding: 12 }}>
          <Text variant="bodySmall" tone="danger">Not interested</Text>
        </Pressable>
      ) : (
        <Note tone="info">{o.status === 'accepted' ? 'You accepted this offer. See it in My orders.' : 'This offer is closed.'}</Note>
      )}
    </Screen>
  );
}
