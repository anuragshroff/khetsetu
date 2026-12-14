import { useTranslation } from 'react-i18next';
import { Text as RNText, type TextProps } from 'react-native';
import { fontFamily, text, useColors, type TextVariant } from '@/theme';

type Tone = 'default' | 'muted' | 'primary' | 'onPrimary' | 'success' | 'danger' | 'info' | 'warning';

/** Inter / Plus Jakarta have no Devanagari or Bengali glyphs: swap to Noto for mr, hi, bn (Design guidelines · Localisation). */
function scriptFont(lang: string, variant: TextVariant) {
  if (variant === 'code') return undefined;
  if (lang === 'mr' || lang === 'hi') return fontFamily.devanagari;
  if (lang === 'bn') return fontFamily.bengali;
  return undefined;
}

export function Text({
  variant = 'body',
  tone = 'default',
  style,
  ...rest
}: TextProps & { variant?: TextVariant; tone?: Tone }) {
  const c = useColors();
  const { i18n } = useTranslation();
  const color = {
    default: c.text,
    muted: c.textMuted,
    primary: c.primary,
    onPrimary: c.onPrimary,
    success: c.onSuccessSubtle,
    danger: c.danger,
    info: c.onInfoSubtle,
    warning: c.onWarningSubtle,
  }[tone];
  const font = scriptFont(i18n.language, variant);
  return <RNText style={[text[variant], { color }, font ? { fontFamily: font } : null, style]} {...rest} />;
}
