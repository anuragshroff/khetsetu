import { View } from 'react-native';
import { useColors } from '@/theme';
import { Text } from './text';

/** A4–A6 "Step n of 3" with segmented bar */
export function StepProgress({ step, total = 3 }: { step: number; total?: number }) {
  const c = useColors();
  return (
    <View style={{ gap: 8 }}>
      <Text variant="bodySmall" tone="primary">Step {step} of {total}</Text>
      <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: step }}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? c.primary : c.border }} />
        ))}
      </View>
    </View>
  );
}
