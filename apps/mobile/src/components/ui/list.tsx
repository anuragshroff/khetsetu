import type { ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { radius, touchTarget, useColors } from '@/theme';
import { Text } from './text';

/** Bordered group of rows separated by hairlines (F10, F11, F12). */
export function ListGroup({ children }: { children: ReactNode }) {
  const c = useColors();
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean);
  return (
    <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: radius.l, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
      {items.map((child, i) => (
        <View key={i} style={i > 0 ? { borderTopWidth: 1, borderColor: c.border } : undefined}>{child}</View>
      ))}
    </View>
  );
}

export function ListRow({
  label,
  value,
  right,
  onPress,
  chevron,
  highlight,
  tone,
}: {
  label: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  highlight?: boolean;
  tone?: 'danger';
}) {
  const c = useColors();
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={{ minHeight: touchTarget, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: highlight ? c.successSubtle : undefined }}>
      <Text variant="bodySmall" style={{ flex: 1 }} tone={tone}>{label}</Text>
      {value ? <Text variant="bodySmall" tone="muted">{value}</Text> : null}
      {right}
      {chevron ? <ChevronRight size={16} strokeWidth={1.5} color={c.textMuted} /> : null}
    </Pressable>
  );
}

export function ToggleRow({ label, value, onValueChange }: { label: string; value: boolean; onValueChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <ListRow
      label={label}
      right={
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={onValueChange}
          trackColor={{ true: c.primary, false: c.textMuted }}
          thumbColor="#FFFFFF"
          // react-native-web colours the "on" thumb separately
          {...({ activeThumbColor: '#FFFFFF' } as object)}
        />
      }
    />
  );
}
