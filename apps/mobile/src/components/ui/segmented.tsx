import { Pressable, View } from 'react-native';
import { radius, touchTarget, useColors } from '@/theme';
import { Text } from './text';

/** F4 Active / Completed switcher */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.neutralSubtle, borderRadius: radius.m, padding: 4 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: touchTarget - 4, borderRadius: radius.m - 2, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.surfaceRaised : 'transparent' }}>
            <Text variant="bodySmall" tone={active ? 'default' : 'muted'}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** F7 filter pills */
export function Pill({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ minHeight: touchTarget, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1, borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.primary : c.surfaceRaised, justifyContent: 'center' }}>
      <Text variant="bodySmall" tone={selected ? 'onPrimary' : 'default'}>{label}</Text>
    </Pressable>
  );
}
