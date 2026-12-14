import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { longDate, isoDay } from '@/lib/format';
import { icon, radius, touchTarget, useColors } from '@/theme';
import { Text } from './text';

/** Day stepper (‹ 16 Jan 2027 ›): no native picker module needed, works the same on web. Value is yyyy-mm-dd. */
export function DateField({ label, value, onChange, min, hint }: { label: string; value: string; onChange: (v: string) => void; min?: string; hint?: string }) {
  const c = useColors();
  const shift = (days: number) => {
    // Noon IST keeps the step on the right calendar day in any device timezone.
    const d = new Date(`${value}T12:00:00+05:30`);
    d.setTime(d.getTime() + days * 86_400_000);
    const next = isoDay(d);
    if (!min || next >= min) onChange(next);
  };
  const atMin = !!min && value <= min;
  const Step = ({ dir }: { dir: -1 | 1 }) => {
    const I = dir < 0 ? ChevronLeft : ChevronRight;
    const disabled = dir < 0 && atMin;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? 'One day earlier' : 'One day later'}
        disabled={disabled}
        onPress={() => shift(dir)}
        onLongPress={() => shift(dir * 7)}
        style={{ width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>
        <I size={icon.size} strokeWidth={icon.stroke} color={c.text} />
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label">{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.border, borderRadius: radius.m, backgroundColor: c.surfaceRaised }}>
        <Step dir={-1} />
        <Text style={{ flex: 1, textAlign: 'center' }} accessibilityLiveRegion="polite">{longDate(value)}</Text>
        <Step dir={1} />
      </View>
      {hint ? <Text variant="caption" tone="muted">{hint}</Text> : null}
    </View>
  );
}
