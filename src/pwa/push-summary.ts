import type { StateV3 } from '../application/repository';
import { buildPushSummary, pausaDoTreino } from '../domain/pushSummary';
import { todayIso } from '../features/treino/util';
import { notifySupport } from './notifications';
import { savePush } from './push';
import { lojaDoAparelho, renovarLembrete } from './renovarLembrete';

export async function trackPushSummary(name: string, state: StateV3, signal: AbortSignal) {
 if (signal.aborted) return;
 const cache = await caches.open(name);
 if (signal.aborted) return;
 const push = state.settings.notifications?.push;
 const path = import.meta.env.BASE_URL + '__push-summary';
 const write = () => cache.put(path, new Response(JSON.stringify(buildPushSummary(state, todayIso(), push?.times ?? {})), {
  headers: { 'Content-Type': 'application/json' },
 }));
 const renovar = () => renovarLembrete({ push, hoje: todayIso(), pausa: pausaDoTreino(state, todayIso(), push?.times.treino), permitido: notifySupport() === 'granted', loja: lojaDoAparelho, salvar: (code, times, pausa) => savePush(code, times, true, pausa) });
 document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { void write().catch(() => {}); void renovar(); }
 }, { signal });
 void renovar();
 await write();
}
