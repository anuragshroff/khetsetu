import { Alert, Platform } from 'react-native';

/**
 * Alert.alert with buttons is a no-op in react-native-web, so on web these fall back to the
 * browser's confirm/alert. Native keeps the platform dialog.
 */
export function confirm(title: string, message: string, ok: string, onOk: () => void, opts: { cancel?: string; destructive?: boolean } = {}) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: opts.cancel ?? 'Cancel', style: 'cancel' },
    { text: ok, style: opts.destructive ? 'destructive' : 'default', onPress: onOk },
  ]);
}

export function notify(title: string, message?: string, onOk?: () => void) {
  if (Platform.OS === 'web') {
    globalThis.alert?.(message ? `${title}\n\n${message}` : title);
    onOk?.();
    return;
  }
  Alert.alert(title, message, [{ text: 'OK', onPress: onOk }]);
}

/** Pick one of a few options (language, crop). Web uses a numbered prompt. */
export function choose(title: string, options: { label: string; onPick: () => void }[]) {
  if (Platform.OS === 'web') {
    const answer = globalThis.prompt?.(`${title}\n${options.map((o, i) => `${i + 1}. ${o.label}`).join('\n')}`, '1');
    const picked = options[Number(answer) - 1];
    picked?.onPick();
    return;
  }
  Alert.alert(title, undefined, [...options.map((o) => ({ text: o.label, onPress: o.onPick })), { text: 'Cancel', style: 'cancel' as const }]);
}
