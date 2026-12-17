// F1 · Home
import { Link, router } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { CropBadge } from '@/components/crop-badge';
import { Button, Card, Empty, QueryScreen, Screen, Text } from '@/components/ui';
import { cropTone, gradeLabel, shortDate } from '@/lib/format';
import { useDashboard } from '@/lib/queries';
import { formatINR, formatKg, icon, radius, touchTarget, useColors } from '@/theme';

export default function Home() {
  const c = useColors();
  const { t } = useTranslation();
  const q = useDashboard();
  if (!q.data) return <QueryScreen query={q} />;

  const { farmer, offers, unread_notifications: unread } = q.data;
  const [featured, ...rest] = offers;

  return (
    <Screen refreshing={q.isRefetching} onRefresh={q.refetch}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profile">
          <Text variant="h2">{t('greeting', { name: farmer.name ?? '' })}</Text>
          <Text variant="bodySmall" tone="muted">{[farmer.location, farmer.acres ? `${farmer.acres} acres` : null].filter(Boolean).join(' · ')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? `Notifications, ${unread} new` : 'Notifications'}
          onPress={() => router.push('/notifications')}
          style={{ width: touchTarget, height: touchTarget, borderRadius: radius.m, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Bell size={icon.size} strokeWidth={icon.stroke} color={c.text} />
          {unread ? <View style={{ position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: c.danger }} /> : null}
        </Pressable>
      </View>

      <Card tone="primary" style={{ gap: 4 }}>
        <Text variant="bodySmall" tone="onPrimary">{t('securedIncome')}</Text>
        <Text variant="display" tone="onPrimary">{formatINR(q.data.secured_income)}</Text>
        <Text variant="caption" tone="onPrimary">
          After transport, packaging and handling · {q.data.confirmed_orders} {q.data.confirmed_orders === 1 ? 'order' : 'orders'} confirmed
        </Text>
        {q.data.vs_mandi && q.data.vs_mandi.gain > 0 ? (
          <Text variant="bodySmall" tone="onPrimary" style={{ marginTop: 8, fontWeight: '600' }}>
            {`${formatINR(q.data.vs_mandi.gain)} more than selling at the mandi`}
          </Text>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="h3">{t('buyersNeed')}</Text>
        <Link href="/offers"><Text variant="bodySmall" tone="primary">{t('seeAll')}</Text></Link>
      </View>

      {featured ? (
        <Card style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <CropBadge code={featured.crop.code} tone={cropTone(featured.crop.code)} />
            <View style={{ flex: 1 }}>
              <Text>{[featured.crop.name, gradeLabel(featured.grade)].filter(Boolean).join(' · ')}</Text>
              <Text variant="caption" tone="muted">{featured.buyer.name} · by {shortDate(featured.deliver_by)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="h3">{formatINR(featured.price_per_kg, 2)}</Text>
              <Text variant="caption" tone="muted">per kg</Text>
            </View>
          </View>
          <View style={{ backgroundColor: c.successSubtle, borderRadius: radius.m, padding: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="bodySmall" tone="success">{featured.provisional ? '≈ ' : ''}{t('takeHome', { kg: featured.quantity_kg })}</Text>
            <Text variant="bodySmall" tone="success">{formatINR(featured.net)}</Text>
          </View>
          <Button title={t('seeOffer')} onPress={() => router.push(`/offer/${featured.id}`)} />
        </Card>
      ) : (
        <Empty title="No buyer offers yet" body="Register your next harvest. We match it with buyers and pool small lots with your neighbours." />
      )}

      {rest.map((o) => (
        <Pressable key={o.id} onPress={() => router.push(`/offer/${o.id}`)} accessibilityRole="button">
          <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <CropBadge code={o.crop.code} tone={cropTone(o.crop.code)} />
            <View style={{ flex: 1 }}>
              <Text>{[o.crop.name, gradeLabel(o.grade)].filter(Boolean).join(' · ')}</Text>
              <Text variant="caption" tone="muted">{formatKg(o.still_needed_kg)} still needed · by {shortDate(o.deliver_by)}</Text>
            </View>
            <Text>{formatINR(o.price_per_kg, 2)}/kg</Text>
          </Card>
        </Pressable>
      ))}

      <Button variant="secondary" title="+ Register a harvest" onPress={() => router.push('/harvest/new')} />
    </Screen>
  );
}
