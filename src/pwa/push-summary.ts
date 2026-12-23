import type { StateV3 } from '../application/repository';
import { buildPushSummary } from '../domain/pushSummary';
import { todayIso } from '../features/treino/util';
import { storageKey } from '../app/mode';
import { notifySupport } from './notifications';
import { savePush } from './push';
import { renovarLembrete } from './renovarLembrete';

const CHAVE = storageKey('lembrete-renovado');
const loja = {
 ler: () => { try { return localStorage.getItem(CHAVE); } catch { return null; } },
 gravar: (dia: string) => { try { localStorage.setItem(CHAVE, dia); } catch { /* sem armazenamento: renova de novo na próxima */ } },
};

export async function trackPushSummary(name: string, state: StateV3, signal: AbortSignal) {
 if (signal.aborted) return;
 const cache = await caches.open(name);
 if (signal.aborted) return;
 const path = import.meta.env.BASE_URL + '__push-summary';
 const write = () => cache.put(path, new Response(JSON.stringify(buildPushSummary(state, todayIso())), {
  headers: { 'Content-Type': 'application/json' },
 }));
 const renovar = () => renovarLembrete({ push: state.settings.notifications?.push, hoje: todayIso(), permitido: notifySupport() === 'granted', loja, salvar: (code, times) => savePush(code, times, true) });
 document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { void write().catch(() => {}); void renovar(); }
 }, { signal });
 void renovar();
 await write();
}
