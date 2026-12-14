import { Tabs } from 'expo-router';
import { Home, IndianRupee, Package, Sprout } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { fontFamily, icon, useColors } from '@/theme';

export default function TabsLayout() {
  const c = useColors();
  const { t } = useTranslation();
  const tabIcon = (I: typeof Home) => ({ color }: { color: import("react-native").ColorValue }) => <I size={icon.size + 2} strokeWidth={icon.stroke} color={color as string} />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: { backgroundColor: c.surfaceRaised, borderTopColor: c.border, height: 76, paddingTop: 8 },
        tabBarLabelStyle: { fontFamily: fontFamily.body, fontSize: 11 },
      }}>
      <Tabs.Screen name="home" options={{ title: t('tabs.home'), tabBarIcon: tabIcon(Home) }} />
      <Tabs.Screen name="harvests" options={{ title: t('tabs.harvests'), tabBarIcon: tabIcon(Sprout) }} />
      <Tabs.Screen name="offers" options={{ title: t('tabs.offers'), tabBarIcon: tabIcon(IndianRupee) }} />
      <Tabs.Screen name="orders" options={{ title: t('tabs.orders'), tabBarIcon: tabIcon(Package) }} />
    </Tabs>
  );
}
