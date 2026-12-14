import { Pressable } from 'react-native';
import { radius, touchTarget, useColors } from '@/theme';
import { Text } from './text';

/** Selectable option. `fill` stretches it across a row (A1 language, F2 grade); otherwise it hugs its label (A5 crops). */
export function Chip({ label, selected, onPress, fill = true }: { label: string; selected?: boolean; onPress?: () => void; fill?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!selected }}
      onPress={onPress}
      style={{
        flex: fill ? 1 : undefined,
        minHeight: touchTarget,
        paddingHorizontal: 16,
        borderRadius: radius.m,
        borderWidth: 1,
        borderColor: selected ? c.primary : c.border,
        backgroundColor: selected ? c.primarySubtle : c.surfaceRaised,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text variant="bodySmall" tone={selected ? 'primary' : 'default'}>{label}</Text>
    </Pressable>
  );
}
