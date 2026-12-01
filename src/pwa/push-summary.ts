import type { StateV3 } from '../application/repository';
import { buildPushSummary } from '../domain/pushSummary';
import { todayIso } from '../features/treino/util';

export async function trackPushSummary(name: string, state: StateV3, signal: AbortSignal) {
 if (signal.aborted) return;
 const cache = await caches.open(name);
 if (signal.aborted) return;
 const path = import.meta.env.BASE_URL + '__push-summary';
 const write = () => cache.put(path, new Response(JSON.stringify(buildPushSummary(state, todayIso())), {
  headers: { 'Content-Type': 'application/json' },
 }));
 document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void write().catch(() => {});
 }, { signal });
 await write();
}
