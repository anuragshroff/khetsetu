import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { catalogueApi, farmerApi, notificationApi, type NewFarm, type NewForecast, type Preferences } from './api';

/** React Query keys and hooks for every farmer screen. Mutations refresh whatever they change. */
export const keys = {
  dashboard: ['dashboard'] as const,
  offers: ['offers'] as const,
  offer: (id: string) => ['offers', id] as const,
  orders: ['orders'] as const,
  payout: (n: string) => ['orders', n, 'payout'] as const,
  shipment: (id: string) => ['shipments', id] as const,
  farms: ['farms'] as const,
  demand: (crop: string, date?: string) => ['demand', crop, date] as const,
  prices: (crop?: string) => ['prices', crop ?? 'default'] as const,
  notifications: ['notifications'] as const,
  preferences: ['preferences'] as const,
  crops: ['crops'] as const,
  hubs: ['hubs'] as const,
};

export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: farmerApi.dashboard });
export const useOffers = () => useQuery({ queryKey: keys.offers, queryFn: farmerApi.offers });
export const useOffer = (id: string) => useQuery({ queryKey: keys.offer(id), queryFn: () => farmerApi.offer(id), enabled: !!id });
export const useOrders = () => useQuery({ queryKey: keys.orders, queryFn: farmerApi.orders });
export const usePayout = (n: string) => useQuery({ queryKey: keys.payout(n), queryFn: () => farmerApi.payout(n), enabled: !!n });
export const useShipment = (id: string) => useQuery({ queryKey: keys.shipment(id), queryFn: () => farmerApi.shipment(id), enabled: !!id });
export const useFarms = () => useQuery({ queryKey: keys.farms, queryFn: farmerApi.farms });
export const useDemandHint = (cropId?: string, date?: string) =>
  useQuery({ queryKey: keys.demand(cropId ?? '', date), queryFn: () => farmerApi.demand(cropId!, date), enabled: !!cropId });
export const usePrices = (crop?: string) => useQuery({ queryKey: keys.prices(crop), queryFn: () => catalogueApi.prices(crop) });
export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: notificationApi.list });
export const usePreferences = () => useQuery({ queryKey: keys.preferences, queryFn: farmerApi.preferences });
export const useCrops = () => useQuery({ queryKey: keys.crops, queryFn: catalogueApi.crops, staleTime: 60 * 60_000 });
export const useHubs = () => useQuery({ queryKey: keys.hubs, queryFn: catalogueApi.hubs, staleTime: 60 * 60_000 });

function useRefresh() {
  const qc = useQueryClient();
  return (...ks: readonly (readonly unknown[])[]) => Promise.all(ks.map((queryKey) => qc.invalidateQueries({ queryKey })));
}

export function useAcceptOffer() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, key }: { id: string; key: string }) => farmerApi.accept(id, key),
    onSuccess: () => refresh(keys.offers, keys.dashboard, keys.orders, keys.farms),
  });
}

export function useRejectOffer() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (id: string) => farmerApi.reject(id), onSuccess: () => refresh(keys.offers, keys.dashboard) });
}

export function useCounterOffer(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: Parameters<typeof farmerApi.counter>[1]) => farmerApi.counter(id, body),
    onSuccess: () => refresh(keys.offers, keys.dashboard),
  });
}

export function useRespondShipment(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (decision: 'approved' | 'declined') => farmerApi.respondShipment(id, decision),
    onSuccess: () => refresh(keys.shipment(id), keys.orders),
  });
}

export function useAddForecast() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (b: NewForecast) => farmerApi.addForecast(b), onSuccess: () => refresh(keys.farms, keys.offers, keys.dashboard) });
}

export function useAddFarm() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (b: NewFarm) => farmerApi.addFarm(b), onSuccess: () => refresh(keys.farms, keys.dashboard) });
}

/** Optimistic: the switch flips at once and rolls back if the server refuses. */
export function useUpdatePreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: Partial<Preferences>) => farmerApi.updatePreferences(b),
    onMutate: async (b) => {
      await qc.cancelQueries({ queryKey: keys.preferences });
      const prev = qc.getQueryData<Preferences>(keys.preferences);
      if (prev) qc.setQueryData(keys.preferences, { ...prev, ...b });
      return { prev };
    },
    onError: (_e, _b, ctx) => ctx?.prev && qc.setQueryData(keys.preferences, ctx.prev),
    onSuccess: (data) => qc.setQueryData(keys.preferences, data),
  });
}

export function useMarkRead() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string | 'all') => (id === 'all' ? notificationApi.readAll() : notificationApi.read(id)),
    onSuccess: () => refresh(keys.notifications, keys.dashboard),
  });
}

export function usePriceAlert() {
  return useMutation({ mutationFn: ({ crop, price }: { crop: string; price: number }) => catalogueApi.priceAlert(crop, price) });
}
