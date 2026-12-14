import { useRef, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { fontFamily, radius, useColors } from '@/theme';
import { Text } from './text';

/** A3 six boxes backed by one hidden input (works with SMS autofill). */
export function OtpInput({ value, onChange, length = 6 }: { value: string; onChange: (v: string) => void; length?: number }) {
  const c = useColors();
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel="6-digit code">
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {Array.from({ length }, (_, i) => {
          const active = i === Math.min(value.length, length - 1);
          return (
            <View
              key={i}
              style={{
                flex: 1,
                aspectRatio: 0.92,
                borderRadius: radius.m,
                borderWidth: active ? 2 : 1,
                borderColor: active ? c.primary : c.border,
                backgroundColor: c.surfaceRaised,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text variant="h3">{value[i] ?? ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus
        maxLength={length}
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1, fontFamily: fontFamily.body }}
      />
    </Pressable>
  );
}
