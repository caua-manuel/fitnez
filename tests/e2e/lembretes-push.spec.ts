import { expect, test } from '@playwright/test';

const worker = 'https://fitnez-push.exemplo.workers.dev';
test.skip(process.env.VITE_PUSH_URL !== worker, 'Requer build com o Worker simulado.');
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
   await page.goto('#perfil');
   const treino = page.getByRole('switch', { name: 'Treino do dia' });
   const dieta = page.getByRole('switch', { name: 'Anotar a comida' });
   const horario = page.getByRole('combobox', { name: 'Horário de Treino do dia' });
   await expect(treino).toHaveAttribute('aria-checked', 'false');
   await expect(dieta).toHaveAttribute('aria-checked', 'false');
   await expect(horario).toHaveValue('10:00');
   await expect(page.getByRole('combobox', { name: 'Horário de Anotar a comida' })).toHaveValue('20:30');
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
   const sendTest = page.getByRole('button', { name: 'Enviar teste' });
   await sendTest.click();
   await expect(page.getByRole('status').filter({ hasText: 'Teste enviado' })).toBeVisible();
   await expect.poll(() => calls.at(-1)?.route).toBe('/v1/teste');
   const section = page.getByRole('group', { name: 'Lembretes diários' });
   await section.scrollIntoViewIfNeeded();
   await page.getByRole('combobox', { name: 'Horário de Anotar a comida' }).focus();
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
