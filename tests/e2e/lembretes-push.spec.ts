import { expect, test } from '@playwright/test';
import { backupFile, importBackup } from './support/adr011';

const worker = 'https://fitnez-push.exemplo.workers.dev';
const mockConfigured = process.env.VITE_PUSH_URL === worker;

test('sem URL, os lembretes ficam ocultos e a CSP não ganha outra origem', async ({ page }) => {
 test.skip(!!process.env.VITE_PUSH_URL, 'Requer build sem configuração de push.');
 // T5.6: o Perfil só abre com plano (sem plano, o app fica nas Boas-vindas).
 await importBackup(page, backupFile());
 await page.goto('#perfil');
 // T5: o interruptor de avisos do descanso é a linha "Fim do descanso" do card Lembretes (html/r4/04).
 await expect(page.getByRole('switch', { name: 'Fim do descanso' })).toBeVisible();
 await expect(page.getByRole('group', { name: 'Lembretes diários' })).toHaveCount(0);
 const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
 expect(csp?.split(';').map(part => part.trim()).find(part => part.startsWith('connect-src'))).toBe("connect-src 'self'");
});
const mockBrowser = () => {
 let subscription: { unsubscribe: () => Promise<boolean>; toJSON: () => object } | null = null;
 let permissions = 0;
 let unsubscribes = 0;
 Object.defineProperty(Notification, 'permission', { get: () => permissions ? 'granted' : 'default', configurable: true });
 Object.defineProperty(Notification, 'requestPermission', { value: async () => { permissions++; return 'granted'; }, configurable: true });
 const manager = {
  getSubscription: async () => subscription,
  subscribe: async () => {
   subscription = {
    unsubscribe: async () => { unsubscribes++; subscription = null; return true; },
    toJSON: () => ({ endpoint: 'https://web.push.apple.com/teste', keys: { p256dh: 'publica', auth: 'auth' } }),
   };
   return subscription;
  },
 };
 Object.defineProperty(navigator.serviceWorker, 'getRegistration', { value: async () => ({ active: true, pushManager: manager }) });
 Object.defineProperty(window, 'pushCounters', { get: () => [permissions, unsubscribes] });
};

for (const colorScheme of ['light', 'dark'] as const) {
 test.describe(colorScheme, () => {
  test.skip(!mockConfigured, 'Requer build com o Worker simulado.');
  test.use({ viewport: { width: 390, height: 844 }, colorScheme, timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block' });
  test('liga, muda horário, envia teste e desliga; falha mantém desligado', async ({ page }) => {
   await page.addInitScript(mockBrowser);
   const calls: { method: string; route: string; body: Record<string, unknown> | null; bearer: string }[] = [];
   let fail = true;
   await page.route(worker + '/**', async route => {
    if (route.request().method() === 'OPTIONS') {
     await route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'PUT, DELETE, POST, OPTIONS' } });
     return;
    }
    const request = route.request();
    calls.push({ method: request.method(), route: new URL(request.url()).pathname, body: request.postDataJSON(), bearer: (await request.allHeaders()).authorization });
    await route.fulfill({ status: fail ? 503 : 204, headers: { 'Access-Control-Allow-Origin': '*' } });
   });
   // T5.6: o Perfil só abre com plano (sem plano, o app fica nas Boas-vindas); antes, um plano sintético.
   await importBackup(page, backupFile());
   // Abertura limpa no Perfil (sem o foco do título da troca de tela, que vem depois de restaurar).
   await page.goto('#perfil'); await page.reload();
   const treino = page.getByRole('switch', { name: 'Treino', exact: true });
   const dieta = page.getByRole('switch', { name: 'Próxima refeição', exact: true });
   const semana = page.getByRole('switch', { name: 'Resumo da semana' });
   const horario = page.getByRole('combobox', { name: 'Horário de Treino', exact: true });
   await expect(treino).toHaveAttribute('aria-checked', 'false');
   await expect(dieta).toHaveAttribute('aria-checked', 'false');
   await expect(horario).toHaveValue('10:00');
   await expect(page.getByRole('combobox', { name: 'Horário de Próxima refeição' })).toHaveValue('11:30');
   await treino.focus();
   await expect(treino).toBeFocused();
   await page.keyboard.press('Space');
   await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível' })).toBeVisible();
   await expect(treino).toHaveAttribute('aria-checked', 'false');
   fail = false;
   await treino.click();
   await expect(treino).toHaveAttribute('aria-checked', 'true');
   await horario.selectOption('10:15');
   await expect.poll(() => calls.at(-1)?.body?.treino).toBe('10:15');
   await dieta.click();
   await expect(dieta).toHaveAttribute('aria-checked', 'true');
   await treino.click();
   await expect(treino).toHaveAttribute('aria-checked', 'false');
   expect(calls.at(-1)?.body?.treino).toBeUndefined();
   // Issue #32: o resumo vai no domingo; o corpo só tem inscrição, fuso, horários e uma data.
   await semana.click();
   await expect(semana).toHaveAttribute('aria-checked', 'true');
   await expect.poll(() => calls.at(-1)?.body?.semana).toBe('6 19:00');
   await semana.click();
   await expect(semana).toHaveAttribute('aria-checked', 'false');
   for (const c of calls) expect(Object.keys(c.body ?? {}).filter(k => !['subscription', 'tz', 'treino', 'dieta', 'semana', 'treinoQuietoAte'].includes(k))).toEqual([]);
   const sendTest = page.getByRole('button', { name: 'Enviar teste' });
   await sendTest.click();
   await expect(page.getByRole('status').filter({ hasText: 'Teste enviado' })).toBeVisible();
   await expect.poll(() => calls.at(-1)?.route).toBe('/v1/teste');
   const section = page.getByRole('group', { name: 'Lembretes diários' });
   await section.scrollIntoViewIfNeeded();
   // Perfil v2 (T5): cada linha tem horário e depois o interruptor; o Tab chega em "Enviar teste" a partir do interruptor
   // da última linha (antes, a partir do horário). Achado na publicação: localmente este teste fica pulado.
   await semana.focus();
   await page.keyboard.press('Tab');
   await expect(sendTest).toBeFocused();
   await expect(sendTest).toHaveCSS('outline-style', 'solid');
   expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
   await page.screenshot({ path: `capturas/lembretes/perfil-${colorScheme === 'light' ? 'claro' : 'escuro'}.png`, animations: 'disabled' });
   await dieta.click();
   await expect(dieta).toHaveAttribute('aria-checked', 'false');
   expect(calls.at(-1)).toMatchObject({ method: 'DELETE', route: '/v1/inscricao' });
   expect(calls[0].body).toEqual({
    tz: 'America/Sao_Paulo', treino: '10:00',
    subscription: { endpoint: 'https://web.push.apple.com/teste', keys: { p256dh: 'publica', auth: 'auth' } },
   });
   expect(new Set(calls.map(call => call.bearer)).size).toBe(1);
   expect(calls[0].bearer).toMatch(/^Bearer [\w-]{43}$/);
   expect(await page.evaluate(() => Reflect.get(window, 'pushCounters'))).toEqual([1, 2]);
  });
 });
}

test('service worker lê o resumo local atualizado e mostra o lembrete', async ({ page, context }) => {
 test.skip(!mockConfigured, 'Requer build com o Worker simulado.');
 await page.addInitScript(mockBrowser);
 await context.grantPermissions(['notifications']);
 await page.route(worker + '/**', route => route.fulfill({ status: 204, headers: {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'PUT, DELETE, POST, OPTIONS',
 } }));
 // T5.6: o Perfil só abre com plano (sem plano, o app fica nas Boas-vindas); antes, um plano sintético.
 await importBackup(page, backupFile());
 await page.goto('#perfil');
 const dieta = page.getByRole('switch', { name: 'Próxima refeição', exact: true });
 await dieta.click();
 await expect(dieta).toHaveAttribute('aria-checked', 'true');

 const readSummary = () => page.evaluate(async () => {
  const path = location.pathname;
  const response = await caches.match(path + '__push-summary', { cacheName: 'fitnez:push-summary:' + path });
  return response?.json();
 });
 const day = await page.evaluate(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); });
 await expect.poll(async () => (await readSummary())?.dieta[day]?.body).toMatch(/^Almoço: arroz, feijão e frango/);
 // Almoço registrado: o texto do dia passa para o lanche. Lembrete desligado não tem texto.
 const backup = backupFile({ [day]: { diet: { eaten: { cafe: true, almoco: true } } } });
 await importBackup(page, backup);
 await expect.poll(async () => (await readSummary())?.dieta[day]?.body).toMatch(/^Lanche: /);
 expect((await readSummary()).treino).toEqual({});
 await expect(dieta).toHaveAttribute('aria-checked', 'true');

 await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
 const serviceWorker = context.serviceWorkers().find(item => item.url().endsWith('/sw.js'));
 expect(serviceWorker).toBeTruthy();
 const notification = await serviceWorker!.evaluate(async () => {
  // Injeta o evento e captura a entrega ao navegador, sem depender das notificações do Windows.
  const scope = globalThis as unknown as EventTarget & { registration: ServiceWorkerRegistration };
  const original = scope.registration.showNotification;
  let shown: NotificationOptions | undefined;
  scope.registration.showNotification = async (_, options) => { shown = options; };
  try {
   const push = new Event('push');
   let done: Promise<void> | undefined;
   Object.assign(push, { data: { text: () => 'dieta' }, waitUntil: (task: Promise<void>) => { done = task; } });
   scope.dispatchEvent(push);
   await done;
   return shown;
  } finally {
   scope.registration.showNotification = original;
  }
 });
 expect(notification).toMatchObject({
  body: expect.stringMatching(/^Lanche: .+\?$/),
  tag: 'lembrete-dieta',
  data: { url: new URL(page.url()).pathname + '?via=aviso#dieta/lanche' },
 });
 await dieta.click();
 await expect(dieta).toHaveAttribute('aria-checked', 'false');
 await expect.poll(readSummary).toBeUndefined();
});

// Issue #32: "hoje não" avisa o servidor só com a data; uma semana fora pausa e a volta pergunta.
test('"Hoje não" manda só a data de silêncio; depois de uma semana, o app pergunta antes de retomar', async ({ page }) => {
 test.skip(!mockConfigured, 'Requer build com o Worker simulado.');
 await page.addInitScript(mockBrowser);
 await page.addInitScript(() => { void Notification.requestPermission(); }); // permissão já dada neste aparelho
 const corpos: (Record<string, unknown> | null)[] = [], metodos: string[] = [];
 await page.route(worker + '/**', route => {
  if (route.request().method() !== 'OPTIONS') { corpos.push(route.request().postDataJSON()); metodos.push(route.request().method()); }
  return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'PUT, DELETE, POST, OPTIONS' } });
 });
 await page.clock.setFixedTime(new Date('2026-12-22T09:00:00'));
 await importBackup(page, backupFile());
 await page.goto('#perfil');
 await page.getByRole('switch', { name: 'Treino', exact: true }).click();
 await expect.poll(() => corpos.at(-1)?.treino).toBe('10:00');
 await page.goto('#inicio');
 await page.getByRole('button', { name: 'Hoje não', exact: true }).click();
 await expect.poll(() => corpos.at(-1)?.treinoQuietoAte).toBe('2026-12-22');
 expect(JSON.stringify(corpos)).not.toMatch(/nao|motivo|Lower|Upper|sess/i);
 await page.getByRole('button', { name: /Fechado/ }).click();
 await expect.poll(() => corpos.at(-1)?.treinoQuietoAte).toBeUndefined();
 const antes = corpos.length;
 await page.clock.setFixedTime(new Date('2026-12-30T09:00:00'));
 await page.reload();
 const pausa = page.getByRole('region', { name: 'Avisos pausados' });
 await expect(pausa).toContainText('Pausei os avisos nesses dias. Quer que eles voltem?');
 expect(corpos).toHaveLength(antes);
 await pausa.getByRole('button', { name: 'Voltar com os avisos' }).click();
 await expect(pausa).toHaveCount(0);
 await expect.poll(() => metodos.at(-1)).toBe('PUT');
 expect(corpos).toHaveLength(antes + 1);
});
