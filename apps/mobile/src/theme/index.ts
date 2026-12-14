import { useColorScheme } from 'react-native';
import { themes, typography as t, type ThemeColors } from '@khetsetu/tokens';

export { space, radius, icon, touchTarget, formatINR, formatKg } from '@khetsetu/tokens';

/** Font family names as registered by expo-font in app/_layout.tsx. */
export const fontFamily = {
  heading: 'PlusJakartaSans_400Regular',
  headingMedium: 'PlusJakartaSans_500Medium',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  mono: 'JetBrainsMono_400Regular',
  devanagari: 'NotoSansDevanagari_400Regular',
  bengali: 'NotoSansBengali_400Regular',
} as const;

export const text = {
  display: { fontFamily: fontFamily.heading, fontSize: t.display.fontSize, lineHeight: t.display.lineHeight },
  h1: { fontFamily: fontFamily.heading, fontSize: t.h1.fontSize, lineHeight: t.h1.lineHeight },
  h2: { fontFamily: fontFamily.heading, fontSize: t.h2.fontSize, lineHeight: t.h2.lineHeight },
  h3: { fontFamily: fontFamily.heading, fontSize: t.h3.fontSize, lineHeight: t.h3.lineHeight },
  bodyLarge: { fontFamily: fontFamily.body, fontSize: t.bodyLarge.fontSize, lineHeight: t.bodyLarge.lineHeight },
  body: { fontFamily: fontFamily.body, fontSize: t.body.fontSize, lineHeight: t.body.lineHeight },
  bodySmall: { fontFamily: fontFamily.body, fontSize: t.bodySmall.fontSize, lineHeight: t.bodySmall.lineHeight },
  caption: { fontFamily: fontFamily.body, fontSize: t.caption.fontSize, lineHeight: t.caption.lineHeight },
  label: { fontFamily: fontFamily.body, fontSize: t.label.fontSize, lineHeight: t.label.lineHeight },
  code: { fontFamily: fontFamily.mono, fontSize: t.code.fontSize, lineHeight: t.code.lineHeight },
} as const;

export type TextVariant = keyof typeof text;

export function useColors(): ThemeColors {
  const scheme = useColorScheme();
  return themes[scheme === 'dark' ? 'dark' : 'light'];
}
