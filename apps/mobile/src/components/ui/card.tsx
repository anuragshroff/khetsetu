import { View, type ViewProps } from 'react-native';
import { radius, useColors } from '@/theme';

export function Card({ style, tone = 'raised', ...rest }: ViewProps & { tone?: 'raised' | 'primary' | 'success' | 'info' }) {
  const c = useColors();
  const bg = { raised: c.surfaceRaised, primary: c.primary, success: c.successSubtle, info: c.infoSubtle }[tone];
  return (
    <View
      style={[
        { backgroundColor: bg, borderRadius: radius.l, padding: 20, borderWidth: tone === 'raised' ? 1 : 0, borderColor: c.border },
        style,
      ]}
      {...rest}
    />
  );
}
