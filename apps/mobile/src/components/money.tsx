import { View } from 'react-native';
import { formatINR, radius, useColors } from '@/theme';
import type { Cost } from '@/lib/api';
import { Text } from './ui';

/** "How it adds up" rows: gross, minus each cost in red mono, divider, total. */
export function CostBreakdown({ title, grossLabel, gross, costs, totalLabel, total }: { title: string; grossLabel: string; gross: number; costs: Cost[]; totalLabel: string; total: number }) {
  const c = useColors();
  return (
    <View style={{ gap: 12 }}>
      <Text variant="bodySmall">{title}</Text>
      <MoneyRow label={grossLabel} value={formatINR(gross)} />
      {costs.map((k) => <MoneyRow key={k.label} label={k.label} value={`- ${formatINR(k.amount)}`} danger />)}
      <View style={{ height: 1, backgroundColor: c.border }} />
      <MoneyRow label={totalLabel} value={formatINR(total)} strong />
    </View>
  );
}

export function MoneyRow({ label, value, danger, strong }: { label: string; value: string; danger?: boolean; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text variant="bodySmall" tone={strong ? 'default' : 'muted'} style={{ flex: 1 }}>{label}</Text>
      <Text variant="code" tone={danger ? 'danger' : 'default'}>{value}</Text>
    </View>
  );
}

/** Shared-truck split bar (F3, F5): one segment per farmer, sized by kg. */
export function PoolBar({ parts }: { parts: number[] }) {
  const c = useColors();
  const colors = [c.primary, '#C0B9B1', '#C8A86B', c.accent];
  return (
    <View style={{ flexDirection: 'row', gap: 2, height: 10, borderRadius: radius.full, overflow: 'hidden' }}>
      {parts.map((p, i) => <View key={i} style={{ flex: p, backgroundColor: colors[i % colors.length] }} />)}
    </View>
  );
}

/** Subtle tinted note box */
export function Note({ children, tone = 'success' }: { children: string; tone?: 'success' | 'info' | 'warning' }) {
  const c = useColors();
  const bg = { success: c.successSubtle, info: c.infoSubtle, warning: c.warningSubtle }[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.m, padding: 12 }}>
      <Text variant="caption" tone={tone} style={{ fontSize: 12, lineHeight: 18 }}>{children}</Text>
    </View>
  );
}
