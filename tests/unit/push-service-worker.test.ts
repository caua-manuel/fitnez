import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const base = '/fitnez/';
const origin = 'https://caua-manuel.github.io';
const source = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8')
 .replace('__APP_BASE__', base).replace('__PRECACHE_LIST__', '[]');
const day = '2026-12-01';
const summary = { v: 2, treino: { [day]: 'Pernas A está parado há 8 dias. A lista já está pronta.' }, dieta: { [day]: { body: 'Almoço: omelete ou macarrão?', meal: 'almoco' } }, semana: { [day]: 'Sua semana: 2 academias e 1 vôlei. Segunda começa outra.' } };

function worker(response?: Response) {
 const handlers: Record<string, (event: any) => void> = {};
 const showNotification = vi.fn().mockResolvedValue(undefined);
 const openWindow = vi.fn().mockResolvedValue(undefined);
 const match = vi.fn().mockResolvedValue(response);
 const context = {
  self: {
   location: { origin }, addEventListener: (event: string, handler: (event: any) => void) => { handlers[event] = handler; },
   registration: { showNotification }, clients: { matchAll: async () => [], openWindow },
  },
  URL, Date, caches: { match },
 };
 runInNewContext(source, context);
 return { handlers, context: context as typeof context & { notificationForPush: (type: string, data: unknown, day: string) => { body: string; route: string; tag: string } }, match, showNotification, openWindow };
}
function event(handler: (event: any) => void, detail: object) {
 return new Promise<void>((resolve, reject) => handler({ ...detail, waitUntil: (task: Promise<void>) => task.then(resolve, reject) }));
}

describe('notificações do service worker', () => {
 it('escolhe os textos exatos e usa mensagem neutra para resumo ausente, corrompido ou vencido', () => {
  const { notificationForPush: render } = worker().context;
  expect(render('treino', summary, day)).toEqual({ body: 'Pernas A está parado há 8 dias. A lista já está pronta.', route: '#inicio', tag: 'lembrete-treino' });
  expect(render('dieta', summary, day)).toEqual({ body: 'Almoço: omelete ou macarrão?', route: '#dieta/almoco', tag: 'lembrete-dieta' });
  expect(render('semana', summary, day)).toEqual({ body: 'Sua semana: 2 academias e 1 vôlei. Segunda começa outra.', route: '#inicio', tag: 'lembrete-semana' });
  // Sem texto para o dia, resumo antigo, corrompido ou comprido demais: aviso curto, sem cobrança.
  for (const ruim of [null, { workouts: [null] }, { ...summary, v: 1 }, { v: 2 }, { v: 2, treino: { [day]: 5 }, dieta: { [day]: { body: 'x'.repeat(200), meal: 'https://x.test' } } }]) {
   expect(render('treino', ruim, day).body).toBe('Abra para ver a sugestão de hoje.');
   expect(render('dieta', ruim, day)).toMatchObject({ body: 'Abra para ver as opções da próxima refeição.', route: '#dieta' });
  }
  expect(render('treino', summary, '2026-12-02').body).toBe('Abra para ver a sugestão de hoje.');
  expect(render('teste', null, day).body).toBe('Lembretes ativados');
 });

 it('sempre mostra, usa rotas fixas e mantém o clique do descanso local', async () => {
  const { handlers, match, showNotification, openWindow } = worker(new Response('incompleto'));
  await event(handlers.push, { data: { text: () => 'treino' } });
  expect(match).toHaveBeenCalledWith(base + '__push-summary', { cacheName: 'fitnez:push-summary:' + base });
  expect(showNotification).toHaveBeenLastCalledWith('Fitnez', { body: 'Abra para ver a sugestão de hoje.', tag: 'lembrete-treino', data: { url: base + '?via=aviso#inicio' } });

  match.mockRejectedValue(new Error('cache indisponível'));
  await event(handlers.push, { data: { text: () => 'dieta' } });
  const [, diet] = showNotification.mock.lastCall!;
  await event(handlers.notificationclick, { notification: { ...diet, close() {} } });
  // Issue #32: sem o texto do dia, o lembrete de comida abre a Dieta.
 expect(openWindow).toHaveBeenLastCalledWith(origin + base + '?via=aviso#dieta');

  await event(handlers.push, { data: { text: () => JSON.stringify({ type: 'treino', url: 'https://outro.test/' }) } });
  const [, invalid] = showNotification.mock.lastCall!;
  await event(handlers.notificationclick, { notification: { ...invalid, close() {} } });
  expect(openWindow).toHaveBeenLastCalledWith(origin + base + '?via=aviso#inicio');

  const current = origin + base + '#treino/UA/executar';
  await event(handlers.notificationclick, { notification: { close() {}, data: { url: current } } });
  expect(openWindow).toHaveBeenLastCalledWith(current);
 });
});
