import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const base = '/fitnez/';
const origin = 'https://caua-manuel.github.io';
const source = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8')
 .replace('__APP_BASE__', base).replace('__PRECACHE_LIST__', '[]');
const day = '2026-12-01';
const summary = { workouts: [null, 'Pernas A', null, null, null, null, null], diet: { day, pending: 3 } };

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
  expect(render('treino', summary, day)).toEqual({ body: 'Hoje é Pernas A. Toque para começar.', route: '#treino/_/hoje', tag: 'lembrete-treino' });
  expect(render('treino', summary, '2026-12-02').body).toBe('Hoje é dia de descanso. Que tal alongar 10 minutos?');
  expect(render('dieta', summary, day).body).toBe('Faltam 3 refeições para anotar hoje.');
  expect(render('dieta', { ...summary, diet: { day, pending: 1 } }, day).body).toBe('Falta 1 refeição para anotar hoje.');
  expect(render('dieta', { ...summary, diet: { day, pending: 0 } }, day).body).toBe('Dieta do dia anotada. Bom trabalho!');
  expect(render('treino', null, day).body).toBe('Hora do treino de hoje.');
  expect(render('treino', { workouts: [] }, day).body).toBe('Hora do treino de hoje.');
  expect(render('dieta', summary, '2026-12-02').body).toBe('Hora de anotar a comida.');
  expect(render('dieta', { ...summary, diet: { day, pending: -1 } }, day).body).toBe('Hora de anotar a comida.');
  expect(render('teste', null, day).body).toBe('Lembretes ativados');
 });

 it('sempre mostra, usa rotas fixas e mantém o clique do descanso local', async () => {
  const { handlers, match, showNotification, openWindow } = worker(new Response('incompleto'));
  await event(handlers.push, { data: { text: () => 'treino' } });
  expect(match).toHaveBeenCalledWith(base + '__push-summary', { cacheName: 'fitnez:push-summary:' + base });
  expect(showNotification).toHaveBeenLastCalledWith('Fitnez', { body: 'Hora do treino de hoje.', tag: 'lembrete-treino', data: { url: base + '?via=aviso#treino/_/hoje' } });

  match.mockRejectedValue(new Error('cache indisponível'));
  await event(handlers.push, { data: { text: () => 'dieta' } });
  const [, diet] = showNotification.mock.lastCall!;
  await event(handlers.notificationclick, { notification: { ...diet, close() {} } });
  // T4: o lembrete da dieta abre o Fim do dia.
 expect(openWindow).toHaveBeenLastCalledWith(origin + base + '?via=aviso#dieta/fim-do-dia');

  await event(handlers.push, { data: { text: () => JSON.stringify({ type: 'treino', url: 'https://outro.test/' }) } });
  const [, invalid] = showNotification.mock.lastCall!;
  await event(handlers.notificationclick, { notification: { ...invalid, close() {} } });
  expect(openWindow).toHaveBeenLastCalledWith(origin + base + '?via=aviso#inicio');

  const current = origin + base + '#treino/UA/executar';
  await event(handlers.notificationclick, { notification: { close() {}, data: { url: current } } });
  expect(openWindow).toHaveBeenLastCalledWith(current);
 });
});
