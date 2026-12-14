// F11 · Shared truck proposal
import { router, useLocalSearchParams } from 'expo-router';

import { Note } from '@/components/money';
import { Badge, Button, Card, ListGroup, ListRow, QueryScreen, Screen, Text } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { notify } from '@/lib/dialog';
import { clock, shortDate } from '@/lib/format';
import { useRespondShipment, useShipment } from '@/lib/queries';
import { formatINR, formatKg, useColors } from '@/theme';

const STATUS: Record<string, string> = { proposed: 'Proposed', quoting: 'Getting quotes', confirmed: 'Confirmed', picked_up: 'Picked up', in_transit: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled' };

export default function SharedTruck() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useShipment(id);
  const respond = useRespondShipment(id);
  if (!q.data) return <QueryScreen query={q} title="Shared truck" />;

  const s = q.data;
  const mine = s.members.find((m) => m.me) ?? s.members[0];
  const total = s.members.reduce((sum, m) => sum + m.share, 0);
  const saving = s.solo_cost !== null ? s.solo_cost - mine.share : null;
  const pending = s.my_approval === 'pending';
  const others = s.members.length - 1;

  function decide(decision: 'approved' | 'declined') {
    respond.mutate(decision, {
      onSuccess: () =>
        notify(
          decision === 'approved' ? 'Approved' : 'Declined',
          decision === 'approved' ? `We confirm the truck once all ${s.members.length} farmers approve.` : 'We will look for another way to move your harvest.',
          () => router.back(),
        ),
      onError: (e) => notify('Could not save', e instanceof ApiError ? e.detail : 'Please try again.'),
    });
  }

  return (
    <Screen
      title="Shared truck"
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      footer={
        pending ? (
          <>
            <Button variant="secondary" style={{ flex: 1 }} title="Decline" disabled={respond.isPending} onPress={() => decide('declined')} />
            <Button style={{ flex: 2 }} title={respond.isPending ? 'Saving…' : 'Approve shared truck'} disabled={respond.isPending} onPress={() => decide('approved')} />
          </>
        ) : undefined
      }>
      <Card style={{ gap: 6 }}>
        <Text variant="bodyLarge">{[s.from?.replace(/ collection hub$/i, ' hub'), s.to].filter(Boolean).join(' → ')}</Text>
        <Text variant="bodySmall" tone="muted">
          {[
            s.pickup_at ? `Pickup ${shortDate(s.pickup_at)}, ${clock(s.pickup_at)}` : null,
            s.provider,
            s.vehicle ? `${formatKg(s.vehicle.capacity_kg)} truck, ${formatKg(s.total_kg)} booked` : `${formatKg(s.total_kg)} booked`,
          ].filter(Boolean).join(' · ')}
        </Text>
        <Badge label={STATUS[s.status] ?? s.status} tone={s.status === 'delivered' ? 'success' : s.status === 'cancelled' ? 'neutral' : 'info'} />
      </Card>

      <Text variant="bodyLarge">Who shares the truck</Text>
      <ListGroup>
        {s.members.map((m) => (
          <ListRow key={m.name} label={`${m.me ? 'You' : m.name} · ${formatKg(m.kg)}`} right={<Text variant="bodySmall">{formatINR(m.share)}</Text>} highlight={m.me} />
        ))}
        <ListRow label={`Truck total · ${formatKg(s.total_kg)}`} right={<Text variant="bodySmall">{formatINR(total)}</Text>} />
      </ListGroup>

      {saving !== null && saving > 0 ? (
        <Card tone="success" style={{ gap: 6, backgroundColor: c.successSubtle }}>
          <Text variant="bodyLarge" tone="primary">You save {formatINR(saving)} on transport</Text>
          <Text variant="bodySmall" tone="muted">
            Split by {s.allocation_method}{s.rate_per_kg ? ` at ${formatINR(s.rate_per_kg, 2)} / kg` : ''}. A truck for your {mine.kg} kg alone would cost about {formatINR(s.solo_cost ?? 0)}. Every farmer sees the same split.
          </Text>
        </Card>
      ) : null}

      {!pending ? <Note tone="info">{s.my_approval === 'approved' ? `You approved this truck${others ? ` with ${others} neighbour${others === 1 ? '' : 's'}` : ''}.` : 'You declined this truck.'}</Note> : null}
    </Screen>
  );
}
