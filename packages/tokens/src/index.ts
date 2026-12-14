/**
 * KhetSetu design tokens — source of truth: khetsetu.figcraft, page "00 · Design System".
 * Primitives + Theme (Light/Dark) + Sizes collections and text styles.
 */

export const primitives = {
  primary: { 50: '#EDF9ED', 100: '#D8EFD7', 200: '#BAE0B9', 300: '#92CC91', 400: '#6BB26C', 500: '#4A984C', 600: '#327B35', 700: '#216225', 800: '#144A18', 900: '#07320B' },
  secondary: { 50: '#FFF3E6', 100: '#FEE3C5', 200: '#F8CB99', 300: '#EDAC5C', 400: '#D98B00', 500: '#B47300', 600: '#915B00', 700: '#734700', 800: '#573500', 900: '#3B2300' },
  accent: { 50: '#F9F4F2', 100: '#F0E5E1', 200: '#E2D0CA', 300: '#CEB4AB', 400: '#B5978C', 500: '#9B7B70', 600: '#7E6157', 700: '#654C43', 800: '#4C3831', 900: '#34251F' },
  neutral: { 50: '#F6F5F3', 100: '#EAE7E4', 200: '#D8D3CE', 300: '#C0B9B1', 400: '#A59D94', 500: '#8A8278', 600: '#70675F', 700: '#58514A', 800: '#423C36', 900: '#2C2823' },
} as const;

const p = primitives;

export const themes = {
  light: {
    background: '#FFFFFF',
    surface: p.neutral[50],
    surfaceRaised: '#FFFFFF',
    text: p.neutral[900],
    textMuted: p.neutral[600],
    border: p.neutral[200],
    primary: p.primary[600],
    primaryHover: p.primary[700],
    onPrimary: '#FFFFFF',
    focus: p.primary[500],
    secondary: p.secondary[600],
    accent: p.accent[600],
    success: '#16A34A',
    warning: '#D97706',
    danger: '#DC2626',
    info: '#2563EB',
    successSubtle: '#E8F5E9',
    onSuccessSubtle: '#1B5E20',
    warningSubtle: '#FEF3E2',
    onWarningSubtle: '#8A4B00',
    infoSubtle: '#E8F0FE',
    onInfoSubtle: '#1E40AF',
    dangerSubtle: '#FDECEC',
    onDangerSubtle: '#B91C1C',
    neutralSubtle: '#EFECE9',
    primarySubtle: '#EDF9ED',
  },
  dark: {
    background: p.neutral[900],
    surface: p.neutral[800],
    surfaceRaised: p.neutral[700],
    text: p.neutral[50],
    textMuted: p.neutral[300],
    border: p.neutral[700],
    primary: p.primary[400],
    primaryHover: p.primary[300],
    onPrimary: p.neutral[900],
    focus: p.primary[400],
    secondary: p.secondary[400],
    accent: p.accent[400],
    success: '#4DCA6F',
    warning: '#FF9F4D',
    danger: '#FF6257',
    info: '#588FFF',
    successSubtle: '#173A1C',
    onSuccessSubtle: '#A5D6A7',
    warningSubtle: '#3D2A0A',
    onWarningSubtle: '#FCD34D',
    infoSubtle: '#172A4A',
    onInfoSubtle: '#93C5FD',
    dangerSubtle: '#4A1717',
    onDangerSubtle: '#FCA5A5',
    neutralSubtle: '#3A3631',
    primarySubtle: '#14301A',
  },
} as const;

export type ThemeName = keyof typeof themes;
export type ThemeColors = { [K in keyof typeof themes.light]: string };

/** Spacing in steps of 8 (Sizes/Space). */
export const space = { 1: 8, 2: 16, 3: 24, 4: 32, 5: 40, 6: 48, 8: 64, 10: 80, 12: 96, 16: 128 } as const;

/** Corners "Soft" (Sizes/Radius). */
export const radius = { s: 4, m: 8, l: 12, full: 9999 } as const;

export const border = { default: 1, focus: 2 } as const;

/** Lucide outline icons, 20 px, 1.5 px stroke. */
export const icon = { size: 20, stroke: 1.5 } as const;

/** Minimum touch target (WCAG / PRD §20.6). */
export const touchTarget = 44;

export const fonts = {
  heading: 'Plus Jakarta Sans',
  body: 'Inter',
  mono: 'JetBrains Mono',
  devanagari: 'Noto Sans Devanagari', // Marathi, Hindi
  bengali: 'Noto Sans Bengali',
} as const;

/** Text styles (scale 1.25, body 16). All weight 400 in the design. */
export const typography = {
  display: { fontFamily: fonts.heading, fontSize: 49, lineHeight: 58 },
  h1: { fontFamily: fonts.heading, fontSize: 39, lineHeight: 46 },
  h2: { fontFamily: fonts.heading, fontSize: 31, lineHeight: 38 },
  h3: { fontFamily: fonts.heading, fontSize: 25, lineHeight: 30 },
  bodyLarge: { fontFamily: fonts.body, fontSize: 20, lineHeight: 30 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  bodySmall: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20 },
  caption: { fontFamily: fonts.body, fontSize: 10, lineHeight: 16 },
  label: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20 },
  code: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 20 },
} as const;

/** Elevation "Subtle" (Shadow/S, M, L). */
export const shadows = {
  s: '0 1px 2px rgba(44, 40, 35, 0.06)',
  m: '0 2px 8px rgba(44, 40, 35, 0.08)',
  l: '0 8px 24px rgba(44, 40, 35, 0.12)',
} as const;

export const locales = ['en', 'mr', 'hi', 'bn'] as const;
export type Locale = (typeof locales)[number];

/** ₹18,400 — Indian grouping, no decimals unless given. */
export function formatINR(amount: number, fractionDigits = 0): string {
  return '₹' + amount.toLocaleString('en-IN', { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits });
}

/** 1,000 kg */
export function formatKg(qty: number): string {
  return `${qty.toLocaleString('en-IN')} kg`;
}
