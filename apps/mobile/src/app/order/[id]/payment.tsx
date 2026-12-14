// F5 · Payment received
import { router, useLocalSearchParams } from 'expo-router';

import { CostBreakdown, Note, PoolBar } from '@/components/money';
import { Button, Card, QueryScreen, Screen, Text } from '@/components/ui';
import { clock, dateTime, firstName, gradeLabel, joinNames, spacedUtr } from '@/lib/format';
import { usePayout } from '@/lib/queries';
import { formatINR, formatKg } from '@/theme';

export default function PaymentReceived() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = usePayout(id);
  if (!q.data) return <QueryScreen query={q} title="Payment received" />;
  const p = q.data;
  const paid = p.status === 'paid';
  const others = p.delivery?.pool.filter((m) => !m.me).map((m) => firstName(m.name)) ?? [];

  return (
    <Screen
      title={paid ? 'Payment received' : 'Payment'}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      footer={
        <>
          <Button variant="secondary" style={{ flex: 1 }} title="Receipt" disabled={!paid} onPress={() => router.push(`/order/${id}/receipt`)} />
          <Button style={{ flex: 2 }} title="Register next harvest" onPress={() => router.push('/harvest/new')} />
        </>
      }>
      <Card style={{ gap: 8 }}>
        <Text variant="bodySmall" tone="muted">{paid ? 'Paid to your bank' : 'On its way to your bank'}</Text>
        <Text variant="display" tone="primary">{formatINR(p.amount)}</Text>
        <Text variant="bodySmall">{p.crop} · {formatKg(p.weighed_kg)} to {p.buyer.name.split(' ')[0]} · {p.order_number}</Text>
        {paid ? <Note>{`Sent to ${p.bank ?? 'your bank'} on ${dateTime(p.paid_at)}${p.utr ? ` · UTR ${spacedUtr(p.utr)}` : ''}`}</Note> : null}
      </Card>

      <Card>
        <CostBreakdown
          title="How it adds up"
          grossLabel={`${formatKg(p.weighed_kg)} × ${formatINR(p.price_per_kg, 2)}`}
          gross={p.gross}
          costs={p.deductions}
          totalLabel={paid ? 'Paid to you' : 'You will receive'}
          total={p.amount}
        />
      </Card>

      {p.delivery ? (
        <Card tone="success" style={{ gap: 12 }}>
          <Text variant="bodySmall">{others.length ? `Delivered with ${joinNames(others)}` : 'Delivered'}</Text>
          {p.delivery.pool.length > 1 ? <PoolBar parts={p.delivery.pool.map((m) => m.kg)} /> : null}
          <Text variant="caption" style={{ fontSize: 12, lineHeight: 18 }}>
            {`${formatKg(p.delivery.total_kg)} reached ${p.delivery.location ?? p.buyer.name}${p.delivery.delivered_at ? ` at ${clock(p.delivery.delivered_at)}` : ''}.${p.delivery.grade ? ` ${gradeLabel(p.delivery.grade)} confirmed on arrival.` : ''}`}
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}
