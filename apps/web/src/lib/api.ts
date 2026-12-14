"use client";

import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";

/** Laravel REST API envelope (PRD §13): { success, message, data, meta, errors }. */
export type ApiResponse<T> = { success: boolean; message?: string; data: T; meta?: Record<string, unknown>; errors?: Record<string, string[]> };

export class ApiError extends Error {
  constructor(message: string, public status: number, public errors?: Record<string, string[]>) {
    super(message);
  }
  /** First validation message for a field, else null. */
  field(name: string) {
    return this.errors?.[name]?.[0] ?? null;
  }
}

/** Calls the Laravel API through the same-origin proxy, which adds the bearer token from the httpOnly cookie. */
export async function ks<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<{ data: T; message?: string }> {
  const method = init.method ?? (init.body === undefined ? "GET" : "POST");
  const res = await fetch(`/api/ks/${path.replace(/^\//, "")}`, {
    method,
    headers: { Accept: "application/json", "Content-Type": "application/json", "x-ks-client": "web" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as Partial<ApiResponse<T>>;
  if (res.status === 401 && typeof window !== "undefined") {
    // Full navigation on purpose: drops every cached query from the expired session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }
  if (!res.ok || body.success === false) {
    throw new ApiError(body.message ?? (res.status >= 500 ? "Something went wrong on our side. Try again." : res.statusText), res.status, body.errors);
  }
  return { data: body.data as T, message: body.message };
}

/** GET with React Query; the query key is the path, so invalidating "buyer" refreshes every buyer screen. */
export function useKs<T>(path: string | null, options: Omit<UseQueryOptions<T, ApiError>, "queryKey" | "queryFn"> = {}) {
  return useQuery<T, ApiError>({
    queryKey: path ? path.split(/[/?]/).filter(Boolean).concat(path) : ["disabled"],
    queryFn: async () => (await ks<T>(path!)).data,
    enabled: path !== null && (options.enabled ?? true),
    staleTime: 15_000,
    ...options,
  });
}

/** POST/PATCH and then refresh the screens whose data the change touches (by top-level key, e.g. ["buyer"]). */
export function useKsMutation<TVars = unknown, TData = unknown>(
  request: (vars: TVars) => { path: string; method?: string; body?: unknown },
  { invalidate = [], onSuccess }: { invalidate?: string[]; onSuccess?: (data: TData, message: string | undefined, vars: TVars) => void } = {},
) {
  const qc = useQueryClient();
  return useMutation<{ data: TData; message?: string }, ApiError, TVars>({
    mutationFn: (vars) => {
      const r = request(vars);
      return ks<TData>(r.path, { method: r.method ?? "POST", body: r.body ?? {} });
    },
    onSuccess: async (res, vars) => {
      await Promise.all(invalidate.map((k) => qc.invalidateQueries({ queryKey: [k] })));
      onSuccess?.(res.data, res.message, vars);
    },
  });
}

export async function signOut() {
  await fetch("/api/session", { method: "DELETE", headers: { "x-ks-client": "web" } }).catch(() => null);
  // Full navigation on purpose: drops every cached query from the old session.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
}
