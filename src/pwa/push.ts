import type { ReminderTimes } from '../application/repository';
import { localDayOf } from '../domain/planStart';
import { lojaDoAparelho, temLembrete } from './renovarLembrete';

const url = import.meta.env.VITE_PUSH_URL;
const publicKey = import.meta.env.VITE_PUSH_PUBLIC_KEY;

export function newPushCode(): string {
 const bytes = crypto.getRandomValues(new Uint8Array(32));
 return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function call(method: 'PUT' | 'DELETE' | 'POST', path: string, code: string, body?: object) {
 const headers = new Headers({ Authorization: `Bearer ${code}` });
 if (body) headers.set('Content-Type', 'application/json');
 const response = await fetch(url + path, {
  method, headers, body: body ? JSON.stringify(body) : undefined,
  credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(10_000),
 }).catch(() => null);
 if (!response?.ok) throw new Error('Não foi possível conectar ao serviço de lembretes.');
}

async function pushManager(): Promise<PushManager> {
 const registration = await navigator.serviceWorker.getRegistration();
 if (!registration?.active) throw new Error('O Fitnez ainda está preparando o uso offline.');
 return registration.pushManager;
}

export async function savePush(code: string, times: ReminderTimes, wasActive: boolean, pausa?: string) {
 const manager = await pushManager();
 let subscription = await manager.getSubscription();
 if (!temLembrete(times)) {
  try {
   await call('DELETE', '/v1/inscricao', code);
  } finally {
   await subscription?.unsubscribe();
  }
  return;
 }

 const key = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
 subscription ??= await manager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
 try {
  const { endpoint, keys } = subscription.toJSON();
  await call('PUT', '/v1/inscricao', code, {
   subscription: { endpoint, keys: { p256dh: keys?.p256dh, auth: keys?.auth } },
   tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
   // Só horários e uma data; nada de treino, comida ou motivo. O resumo vai sempre no domingo (dia 6, com segunda = 0).
   ...(times.treino ? { treino: times.treino } : {}), ...(times.dieta ? { dieta: times.dieta } : {}), ...(times.semana ? { semana: `6 ${times.semana}` } : {}),
   ...(pausa && times.treino ? { treinoQuietoAte: pausa } : {}),
  });
  lojaDoAparelho.gravar({ dia: localDayOf(Date.now()), ...(pausa ? { pausa } : {}) }); // qualquer gravação aceita já conta como a renovação do dia (issue #31)
 } catch (error) {
  if (!wasActive) await subscription.unsubscribe().catch(() => undefined);
  throw error;
 }
}

export function testPush(code: string) {
 return call('POST', '/v1/teste', code);
}
