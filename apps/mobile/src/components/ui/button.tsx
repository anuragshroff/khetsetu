import { Pressable, StyleSheet, type PressableProps, type ViewStyle } from 'react-native';
import { radius, touchTarget, useColors } from '@/theme';
import { Text } from './text';

type Variant = 'primary' | 'secondary' | 'ghost';

export function Button({
  title,
  variant = 'primary',
  style,
  ...rest
}: PressableProps & { title: string; variant?: Variant; style?: ViewStyle }) {
  const c = useColors();
  const bg = variant === 'primary' ? c.primary : variant === 'secondary' ? c.surfaceRaised : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: pressed && variant === 'primary' ? c.primaryHover : bg,
          borderColor: variant === 'secondary' ? c.border : 'transparent',
          opacity: rest.disabled ? 0.5 : 1,
        },
        style,
      ]}
      {...rest}>
      <Text variant="bodySmall" style={{ fontSize: 14 }} tone={variant === 'primary' ? 'onPrimary' : 'default'}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: Math.max(touchTarget, 52),
    borderRadius: radius.m,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
});
