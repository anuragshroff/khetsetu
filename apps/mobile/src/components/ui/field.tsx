import { TextInput, View, type TextInputProps } from 'react-native';
import { fontFamily, radius, touchTarget, useColors } from '@/theme';
import { Text } from './text';

export function Field({ label, hint, ...input }: TextInputProps & { label: string; hint?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">{label}</Text>
      <TextInput
        placeholderTextColor={c.textMuted}
        style={{
          minHeight: Math.max(touchTarget, 46),
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: radius.m,
          backgroundColor: c.surfaceRaised,
          paddingHorizontal: 12,
          fontFamily: fontFamily.body,
          fontSize: 16,
          color: c.text,
        }}
        {...input}
      />
      {hint ? <Text variant="caption" tone="muted">{hint}</Text> : null}
    </View>
  );
}
