import Svg, { Path, Rect } from 'react-native-svg';

/** KhetSetu mark (FigCraft "Logo / Mark" and "Logo / Mark inverse"). */
export function LogoMark({ size = 64, inverse = false }: { size?: number; inverse?: boolean }) {
  const bg = inverse ? '#FFFFFF' : '#327B35';
  const fg = inverse ? '#327B35' : '#FFFFFF';
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="KhetSetu">
      <Rect width={64} height={64} rx={16} fill={bg} />
      <Path d="M12 52C25.333 30.667 38.667 30.667 52 52" stroke={fg} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M9 36H55" stroke={fg} strokeWidth={4} strokeLinecap="round" />
      <Path d="M32 36V21" stroke={fg} strokeWidth={3} strokeLinecap="round" />
      <Path d="M47 13C39 13 33 18 32 26C40 26 46 21 47 13Z" fill={fg} />
      <Path d="M19 20C26 20 31 24 32 30C25 30 20 27 19 20Z" fill={fg} />
    </Svg>
  );
}
