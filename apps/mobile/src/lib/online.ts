import { useEffect, useState } from 'react';
import { API_URL } from './api';

const fmt = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/**
 * Lightweight reachability check against the API (no extra native module).
 * Pings /up-equivalent every 20 s; "lastSync" is the last time it answered.
 */
export function useOnline() {
  const [state, setState] = useState({ online: true, lastSync: fmt(new Date()) });

  useEffect(() => {
    let alive = true;
    const base = API_URL.replace(/\/api\/v1\/?$/, '');
    async function ping() {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 4000);
        await fetch(`${base}/up`, { signal: ctrl.signal });
        clearTimeout(t);
        if (alive) setState({ online: true, lastSync: fmt(new Date()) });
      } catch {
        if (alive) setState((s) => ({ ...s, online: false }));
      }
    }
    ping();
    const id = setInterval(ping, 20_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return state;
}
