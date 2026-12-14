// F13 · Notifications (with offline banner)
import { router, type Href } from 'expo-router';
import { Bell, Check, Clock, IndianRupee, TrendingUp, Truck } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { IconTile } from '@/components/icon-tile';
import { Empty, QueryState, Screen, Text } from '@/components/ui';
import type { Notice, NoticeIcon } from '@/lib/api';
import { ago } from '@/lib/format';
import { useOnline } from '@/lib/online';
import { useMarkRead, useNotifications } from '@/lib/queries';
import { radius, useColors } from '@/theme';

const icons = { rupee: IndianRupee, truck: Truck, clock: Clock, check: Check, trend: TrendingUp, bell: Bell };
const tones: Record<NoticeIcon, 'raised' | 'warning' | 'success' | 'neutral'> = { rupee: 'raised', truck: 'raised', clock: 'warning', check: 'success', trend: 'neutral', bell: 'neutral' };

export default function Notifications() {
  const c = useColors();
  const { online, lastSync } = useOnline();
  const q = useNotifications();
  const mark = useMarkRead();
  const items = q.data?.items ?? [];

  function open(n: Notice) {
    if (!n.read) mark.mutate(n.id);
    if (n.href) router.push(n.href as Href);
  }

  return (
    <Screen title="Notifications" refreshing={q.isRefetching} onRefresh={q.refetch}>
      {!online ? (
        <View style={{ backgroundColor: c.warningSubtle, borderRadius: radius.l, padding: 14 }} accessibilityRole="alert">
          <Text variant="bodySmall" tone="warning">You are offline. Showing updates saved at {lastSync}; new ones arrive when you reconnect.</Text>
        </View>
      ) : null}
      {q.data?.unread ? (
        <Pressable onPress={() => mark.mutate('all')} accessibilityRole="button" style={{ alignSelf: 'flex-end', marginTop: -8 }}>
          <Text variant="bodySmall" tone="primary">Mark all as read</Text>
        </Pressable>
      ) : null}
      {!q.data ? <QueryState query={q} /> : null}
      {q.data && items.length === 0 ? <Empty title="No notifications yet" body="Offers, pickups and payments show up here." /> : null}
      {items.length ? (
        <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: radius.l, overflow: 'hidden', backgroundColor: c.surfaceRaised }}>
          {items.map((n, i) => (
            <Pressable
              key={n.id}
              onPress={() => open(n)}
              accessibilityRole="button"
              accessibilityLabel={`${n.read ? '' : 'New. '}${n.title}`}
              style={{ flexDirection: 'row', gap: 12, padding: 14, backgroundColor: n.read ? undefined : c.successSubtle, borderTopWidth: i ? 1 : 0, borderColor: n.read ? c.border : 'transparent' }}>
              <IconTile Icon={icons[n.icon] ?? Bell} tone={tones[n.icon] ?? 'neutral'} size={36} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodySmall">{n.title}</Text>
                <Text variant="bodySmall" tone="muted">{[n.body, ago(n.created_at)].filter(Boolean).join(' · ')}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
