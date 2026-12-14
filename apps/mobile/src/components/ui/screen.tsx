import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { icon, touchTarget, useColors } from '@/theme';
import { Text } from './text';

/**
 * Page shell: Surface background, 20 px gutters, optional back title (h2 like the frames)
 * and a sticky footer for the primary action. Pass onRefresh for pull-to-refresh.
 */
export function Screen({
  children,
  footer,
  title,
  back = true,
  refreshing = false,
  onRefresh,
}: {
  children: ReactNode;
  footer?: ReactNode;
  title?: string;
  back?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const c = useColors();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.surface }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} /> : undefined}
          contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 40 }}>
          {title ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: back ? -12 : 0 }}>
              {back ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={{ width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' }}>
                  <ChevronLeft size={icon.size + 4} strokeWidth={icon.stroke} color={c.text} />
                </Pressable>
              ) : null}
              <Text variant="h2" style={{ flex: 1 }}>{title}</Text>
            </View>
          ) : null}
          {children}
        </ScrollView>
        {footer ? (
          <View style={{ padding: 20, paddingBottom: 28, borderTopWidth: 1, borderColor: c.border, backgroundColor: c.surfaceRaised, flexDirection: 'row', gap: 12 }}>
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
