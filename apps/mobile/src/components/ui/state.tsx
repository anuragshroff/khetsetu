import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { ApiError } from '@/lib/api';
import { useColors } from '@/theme';
import { Button } from './button';
import { Card } from './card';
import { Screen } from './screen';
import { Text } from './text';

/** Loading / error placeholder for a screen whose data has not arrived yet. */
export function QueryScreen({ query, title, back }: { query: UseQueryResult<unknown>; title?: string; back?: boolean }) {
  return (
    <Screen title={title} back={back}>
      <QueryState query={query} />
    </Screen>
  );
}

export function QueryState({ query }: { query: UseQueryResult<unknown> }) {
  const c = useColors();
  if (query.isError) {
    const e = query.error;
    const offline = e instanceof ApiError && e.status === 0;
    return (
      <Card style={{ gap: 12 }}>
        <Text variant="bodyLarge">{offline ? 'You are offline' : e instanceof ApiError && e.status === 404 ? 'Not found' : 'Something went wrong'}</Text>
        <Text variant="bodySmall" tone="muted">{e instanceof ApiError ? e.detail : 'Please try again.'}</Text>
        <Button variant="secondary" title="Try again" onPress={() => query.refetch()} />
      </Card>
    );
  }
  return (
    <View style={{ paddingVertical: 48, alignItems: 'center' }} accessibilityLabel="Loading">
      <ActivityIndicator color={c.primary} />
    </View>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <Card style={{ gap: 8 }}>
      <Text variant="bodyLarge">{title}</Text>
      {body ? <Text variant="bodySmall" tone="muted">{body}</Text> : null}
      {action}
    </Card>
  );
}
