import { View, type ViewProps } from 'react-native';
import { radius, useColors } from '@/theme';
import { Text } from './text';

export type BadgeTone = 'success' | 'warning' | 'info' | 'danger' | 'neutral';

export type BadgeProps = Omit<ViewProps, 'children'> & {
  label: string;
  tone: BadgeTone;
};

export function Badge({ label, tone, style, accessibilityLabel = label, ...rest }: BadgeProps) {
  const c = useColors();
  const map = {
    success: [c.successSubtle, c.onSuccessSubtle],
    warning: [c.warningSubtle, c.onWarningSubtle],
    info: [c.infoSubtle, c.onInfoSubtle],
    danger: [c.dangerSubtle, c.onDangerSubtle],
    neutral: [c.neutralSubtle, c.text],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          backgroundColor: bg,
          borderRadius: radius.full,
          paddingHorizontal: 10,
          paddingVertical: 4,
          alignSelf: 'flex-start',
        },
        style,
      ]}
      {...rest}
    >
      <Text variant="caption" numberOfLines={1} style={{ color: fg, fontSize: 11 }}>
        {label}
      </Text>
    </View>
  );
}
