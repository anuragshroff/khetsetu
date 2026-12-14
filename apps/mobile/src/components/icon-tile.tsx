import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { icon, radius, useColors } from '@/theme';

export function IconTile({ Icon, tone = 'neutral', size = 40 }: { Icon: LucideIcon; tone?: 'neutral' | 'success' | 'info' | 'warning' | 'raised'; size?: number }) {
  const c = useColors();
  const [bg, fg] = {
    neutral: [c.neutralSubtle, c.textMuted],
    success: [c.successSubtle, c.onSuccessSubtle],
    info: [c.infoSubtle, c.onInfoSubtle],
    warning: [c.warningSubtle, c.onWarningSubtle],
    raised: [c.surfaceRaised, c.primary],
  }[tone];
  return (
    <View style={{ width: size, height: size, borderRadius: radius.m, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={icon.size} strokeWidth={icon.stroke} color={fg} />
    </View>
  );
}
