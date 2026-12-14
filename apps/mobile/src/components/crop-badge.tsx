import { View } from 'react-native';
import { radius, useColors } from '@/theme';
import { Text } from './ui';

/** Three-letter crop tile used in offer lists (TOM, ONI…). */
export function CropBadge({ code, tone = 'danger' }: { code: string; tone?: 'danger' | 'warning' | 'success' }) {
  const c = useColors();
  const bg = { danger: c.dangerSubtle, warning: c.warningSubtle, success: c.successSubtle }[tone];
  const fg = { danger: c.onDangerSubtle, warning: c.onWarningSubtle, success: c.onSuccessSubtle }[tone];
  return (
    <View style={{ width: 44, height: 44, borderRadius: radius.m, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text variant="caption" style={{ color: fg }}>{code}</Text>
    </View>
  );
}
