// F6 · Receipt
import { useLocalSearchParams } from 'expo-router';
import { Linking, Share, View } from 'react-native';

import { LogoMark } from '@/components/logo';
import { notify } from '@/lib/dialog';
import { Badge, Button, Card, QueryScreen, Screen, Text } from '@/components/ui';
import { clock, gradeLabel, longDate, spacedUtr } from '@/lib/format';
import { usePayout } from '@/lib/queries';
import { formatINR, formatKg, useColors } from '@/theme';

export default function Receipt() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = usePayout(id);
  if (!q.data) return <QueryScreen query={q} title="Receipt" />;
  const p = q.data;
  const costs = p.deductions.reduce((s, d) => s + d.amount, 0);
  const when = p.paid_at ? `${longDate(p.paid_at)}, ${clock(p.paid_at)}` : '';
  const utrLine = p.utr ? `UTR ${spacedUtr(p.utr)} · escrow released by KhetSetu` : 'Payment reference pending';
  const line = `${p.crop} · ${formatKg(p.weighed_kg)} to ${p.buyer.name} · ${p.order_number}`;
  const summary = `KhetSetu payment receipt ${p.receipt_number ?? ''}\n${line}\nPaid ${formatINR(p.amount)} to ${p.bank ?? 'bank'} on ${when}\n${utrLine}`;

  async function whatsapp() {
    const url = `whatsapp://send?text=${encodeURIComponent(summary)}`;
    if (await Linking.canOpenURL(url).catch(() => false)) return Linking.openURL(url);
    return Share.share({ message: summary });
  }

  const rows: [string, string][] = [
    ['Farmer', [p.farmer.name, p.farmer.village].filter(Boolean).join(', ')],
    ['Buyer', [p.buyer.name, p.buyer.city].filter(Boolean).join(', ')],
    ['Crop', [p.crop, p.variety, gradeLabel(p.grade)].filter(Boolean).join(' · ')],
    [p.hub ? `Weighed at ${p.hub.replace(/ collection hub$/i, ' hub')}` : 'Weighed', `${formatKg(p.weighed_kg)} × ${formatINR(p.price_per_kg, 2)}`],
  ];

  const Row = ({ label, value, danger }: { label: string; value: string; danger?: boolean }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text variant="bodySmall" tone="muted">{label}</Text>
      <Text variant="bodySmall" tone={danger ? 'danger' : 'default'} style={{ flexShrink: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );

  return (
    <Screen
      title="Receipt"
      footer={
        <>
          <Button variant="secondary" style={{ flex: 1 }} title="Download" onPress={() => notify('Download', 'PDF receipts are coming soon. Use Share for now.')} />
          <Button style={{ flex: 2 }} title="Share on WhatsApp" onPress={whatsapp} />
        </>
      }>
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <LogoMark size={30} />
            <Text variant="bodyLarge">Khet<Text variant="bodyLarge" tone="primary">Setu</Text></Text>
          </View>
          <Badge label={p.status === 'paid' ? 'Paid' : 'Pending'} tone={p.status === 'paid' ? 'success' : 'warning'} />
        </View>
        <View style={{ gap: 4 }}>
          <Text variant="bodyLarge">Payment receipt</Text>
          <Text variant="bodySmall" tone="muted">{[p.receipt_number, when].filter(Boolean).join(' · ')}</Text>
        </View>
        <View style={{ height: 1, backgroundColor: c.border }} />
        {rows.map(([l, v]) => <Row key={l} label={l} value={v} />)}
        <Row label="Crop value" value={formatINR(p.gross)} />
        <Row label="Transport, crates, loading" value={`– ${formatINR(costs)}`} danger />
        <View style={{ height: 1, backgroundColor: c.border }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="bodySmall">Paid to {p.bank ?? 'your bank'}</Text>
          <Text variant="h2" tone="primary">{formatINR(p.amount)}</Text>
        </View>
        <Text variant="bodySmall" tone="muted">{utrLine}</Text>
      </Card>
      <Text variant="bodySmall" tone="muted">Keep this receipt. Banks accept it as proof of farm income for crop loans.</Text>
    </Screen>
  );
}
