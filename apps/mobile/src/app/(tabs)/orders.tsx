// F4 · My orders
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Badge, Card, Empty, QueryState, Screen, Segmented, Text } from '@/components/ui';
import type { Order } from '@/lib/api';
import { isClosed, orderBadge, orderTimeline, shortDate, vsMandiLine, weighNote, type TimelineStep } from '@/lib/format';
import { useOrders } from '@/lib/queries';
import { formatINR, formatKg, useColors } from '@/theme';

function target(o: Order): Href | null {
  if (o.payout?.status === 'paid') return `/order/${o.number}/payment`;
  if (o.shipment) return `/truck/${o.shipment.id}`;
  return null;
}

export default function Orders() {
  const c = useColors();
  const q = useOrders();
  const [tab, setTab] = useState<'active' | 'completed'>('active');
  const orders = q.data ?? [];
  const active = orders.filter((o) => !isClosed(o));
  const completed = orders.filter(isClosed);
  const shown = tab === 'active' ? active : completed;

  return (
    <Screen title="My orders" back={false} refreshing={q.isRefetching} onRefresh={q.refetch}>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'active', label: `Active (${active.length})` },
          { value: 'completed', label: `Completed (${completed.length})` },
        ]}
      />
      {!q.data ? <QueryState query={q} /> : null}
      {q.data && shown.length === 0 ? (
        <Empty title={tab === 'active' ? 'No active orders' : 'No completed orders yet'} body={tab === 'active' ? 'Accept a buyer offer and it appears here until the money reaches your bank.' : undefined} />
      ) : null}

      {shown.map((o) => {
        const badge = orderBadge(o);
        const href = target(o);
        const pooling = badge.label === 'Pooling';
        const paid = o.payout?.status === 'paid';
        const note = weighNote(o);
        const buyerLine = pooling
          ? `${o.buyer.name} · pool ${o.shipment?.fill_percent ?? 0}% full${o.deliver_by ? ` · by ${shortDate(o.deliver_by)}` : ''}`
          : paid
            ? `${o.buyer.name} · paid ${shortDate(o.payout?.paid_at)}`
            : `${o.buyer.name} · ${o.number}`;
        return (
          <Pressable key={o.id} disabled={!href} onPress={() => href && router.push(href)} accessibilityRole="button">
            <Card style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text>{o.crop} · {formatKg(o.quantity_kg)}</Text>
                  <Text variant="caption" tone="muted">{buyerLine}</Text>
                </View>
                <Badge label={badge.label} tone={badge.tone} />
              </View>
              {!isClosed(o) && !pooling ? <Timeline steps={orderTimeline(o)} /> : null}
              {!isClosed(o) ? (
                <View style={{ gap: 8, borderTopWidth: 1, borderColor: c.border, paddingTop: 14 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text variant="bodySmall" tone="muted">{o.picked_up_at ? 'You will receive' : 'Expected take home'}</Text>
                    <Text variant="h3">{formatINR(o.amount)}</Text>
                  </View>
                  {note ? <Text variant="caption" tone="muted">{note}</Text> : null}
                  {o.vs_mandi ? <Text variant="bodySmall" tone={o.vs_mandi.gain >= 0 ? 'success' : 'warning'}>{vsMandiLine(o.vs_mandi)}</Text> : null}
                  {o.shipment?.my_approval === 'pending' ? <Text variant="bodySmall" tone="primary">Shared truck needs your approval →</Text> : null}
                </View>
              ) : null}
              {paid && o.vs_mandi ? <Text variant="bodySmall" tone={o.vs_mandi.gain >= 0 ? 'success' : 'warning'}>{vsMandiLine(o.vs_mandi)}</Text> : null}
              {paid ? <Text variant="bodySmall" tone="primary">{formatINR(o.amount)} paid · see receipt →</Text> : null}
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}

function Timeline({ steps }: { steps: TimelineStep[] }) {
  const c = useColors();
  return (
    <View style={{ gap: 12 }}>
      {steps.map((s) => (
        <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: s.state === 'done' ? c.primary : 'transparent',
              borderWidth: s.state === 'done' ? 0 : 1.5,
              borderColor: s.state === 'current' ? c.primary : c.border,
            }}
          />
          <Text variant="bodySmall" tone={s.state === 'current' ? 'primary' : 'default'} style={{ flex: 1 }}>{s.label}</Text>
          <Text variant="caption" tone="muted">{s.meta}</Text>
        </View>
      ))}
    </View>
  );
}
