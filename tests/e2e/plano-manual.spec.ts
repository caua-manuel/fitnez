import { expect, test, type Page } from '@playwright/test';
import type { StateV3 } from '../../src/application/repository';

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
const enabled = process.env.VITE_MANUAL_PLAN === '1';
const wizard = (page: Page) => page.locator('.as[role=dialog]');
const next = (page: Page) => wizard(page).getByRole('button', { name: 'Continuar', exact: true }).click();
const heading = (page: Page, name: string | RegExp) => wizard(page).getByRole('heading', { name, level: 1 });

async function begin(page: Page, theme?: string) {
 await page.goto('./');
 if (theme) {
  await expect(wizard(page).getByRole('button', { name: 'Eu mesmo monto', exact: true })).toBeVisible();
  await capture(page, '00-entrada', theme);
 }
 await wizard(page).getByRole('button', { name: 'Eu mesmo monto', exact: true }).click();
 await expect(heading(page, /Alguma destas situações/)).toBeFocused();
}

async function capture(page: Page, name: string, theme: string) {
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 await page.screenshot({ path: `capturas/eu-mesmo-monto/${name}-${theme}.png` });
}

for (const theme of ['light', 'dark'] as const) {
 test(`entrada, segurança e rascunho no tema ${theme}`, async ({ page }) => {
  test.skip(!enabled, 'Requer build com VITE_MANUAL_PLAN=1');
  await page.emulateMedia({ colorScheme: theme });
  await begin(page, theme);
  await wizard(page).getByRole('checkbox', { name: 'Nenhuma dessas' }).check();
  await capture(page, '01-seguranca', theme);
  await next(page);
  await expect(heading(page, 'Seus dados para a dieta')).toBeFocused();
  await capture(page, '02-dados', theme);
  await wizard(page).getByRole('radio', { name: 'Manter as metas atuais' }).evaluate(element => element.scrollIntoView({ block: 'start' }));
  await capture(page, '02-objetivo-opcional', theme);
  await wizSkip(page);
  await expect(heading(page, 'Seu nível e seu tempo')).toBeFocused();
  await wizard(page).getByRole('radio', { name: 'Treino há 1 ano ou mais' }).check();
  await capture(page, '04-nivel-e-tempo', theme);
  await next(page);
  await expect(heading(page, /Quantos dias/)).toBeFocused();
  await wizard(page).getByRole('radio', { name: '3 dias' }).check();
  await capture(page, '05-dias', theme);
  await next(page);
  await expect(heading(page, 'Nome e tipo de cada dia')).toBeFocused();
  await wizard(page).getByLabel('Nome do treino 1').fill('Meu treino A');
  await page.keyboard.press('Escape');
  await expect(heading(page, /Quantos dias/)).toBeFocused();
  await next(page);
  await expect(wizard(page).getByLabel('Nome do treino 1')).toHaveValue('Meu treino A');
  await capture(page, '06-nomes-e-tipos', theme);
 });

 test(`gestação e transtorno no tema ${theme}`, async ({ page }) => {
  test.skip(!enabled, 'Requer build com VITE_MANUAL_PLAN=1');
  await page.emulateMedia({ colorScheme: theme });
  await begin(page);
  await wizard(page).getByRole('checkbox', { name: 'Estou grávida' }).check();
  await next(page);
  await expect(heading(page, 'Ainda não dá para montar seu plano')).toBeFocused();
  await expect(wizard(page).getByText(/Na gravidez, o treino muda/)).toBeVisible();
  await expect(wizard(page).getByRole('link')).toHaveCount(0);
  await expect(wizard(page).getByRole('button')).toHaveCount(1);
  await capture(page, '03-orientacao', theme);
  await wizard(page).getByRole('button', { name: 'Voltar', exact: true }).click();
  await wizard(page).getByRole('checkbox', { name: 'Estou grávida' }).uncheck();
  await wizard(page).getByRole('checkbox', { name: /transtorno alimentar/ }).check();
  await next(page);
  await wizSkip(page);
  await expect(heading(page, 'Antes de continuar')).toBeFocused();
  await capture(page, '03-avisos', theme);
  await next(page);
  await wizard(page).getByRole('radio', { name: 'Treino há 1 ano ou mais' }).check();
  await expect(wizard(page).getByRole('radio', { name: '60 a 90 min' })).toHaveCount(0);
  await next(page);
  await expect(wizard(page).getByRole('radio', { name: '4 dias' })).toBeVisible();
  await expect(wizard(page).getByRole('radio', { name: /[56] dias/ })).toHaveCount(0);
 });
}

const wizSkip = (page: Page) => wizard(page).getByRole('button', { name: 'Pular', exact: true }).click();

async function prepareDays(page: Page, dayNames: string[]) {
 await begin(page);
 await wizard(page).getByRole('checkbox', { name: 'Nenhuma dessas' }).check();
 await next(page);
 await wizSkip(page);
 await wizard(page).getByRole('radio', { name: 'Treino há 1 ano ou mais' }).check();
 await next(page);
 await wizard(page).getByRole('radio', { name: `${dayNames.length} dias` }).check();
 await next(page);
 for (const [i, name] of dayNames.entries()) await wizard(page).getByLabel(`Nome do treino ${i + 1}`).fill(name);
 await next(page);
}

async function addExercise(page: Page, query: string, name: string) {
 await wizard(page).getByRole('searchbox', { name: 'Buscar exercício' }).fill(query);
 await wizard(page).getByRole('button', { name: `Adicionar ${name}`, exact: true }).click();
}

test('busca, edição e ordem pelos botões e por arraste', async ({ page }) => {
 test.skip(!enabled, 'Requer build com VITE_MANUAL_PLAN=1');
 await prepareDays(page, ['Treino A', 'Treino B']);
 await wizard(page).getByRole('searchbox', { name: 'Buscar exercício' }).fill('zzzzzz');
 await expect(wizard(page).getByText('Nenhum exercício encontrado.')).toBeVisible();
 await next(page);
 await expect(wizard(page).getByRole('alert')).toHaveText('Escolha ao menos um exercício em Treino A');
 await wizard(page).getByLabel('Grupo muscular').selectOption('peito');
 await addExercise(page, 'supino', 'Supino com halteres');
 await addExercise(page, 'flexao', 'Flexão de braço');
 await wizard(page).getByLabel('Treino do dia').selectOption('1');
 await wizard(page).getByLabel('Grupo muscular').selectOption('');
 await addExercise(page, 'agachamento', 'Agachamento com barra');
 await next(page);
 await expect(heading(page, 'Séries e repetições')).toBeFocused();
 await wizard(page).getByLabel('Treino do dia').selectOption('0');
 await wizard(page).getByRole('button', { name: 'Editar séries e repetições de Supino com halteres' }).click();
 const sheet = page.getByRole('dialog', { name: 'Supino com halteres' });
 await sheet.getByLabel('Séries do bloco 1', { exact: true }).fill('13');
 await sheet.getByRole('button', { name: 'Salvar' }).click();
 await expect(sheet.getByText('Use de 1 a 12 séries.')).toBeVisible();
 await sheet.getByLabel('Séries do bloco 1', { exact: true }).fill('4');
 await sheet.getByLabel('Repetições do bloco 1', { exact: true }).fill('9-11');
 await sheet.getByRole('button', { name: 'Salvar' }).click();
 await expect(wizard(page).getByText(/9–11/)).toBeVisible();
 await next(page);
 const order = wizard(page).getByRole('list', { name: 'Ordem dos exercícios' });
 const names = () => order.getByRole('heading').allTextContents();
 await expect.poll(names).toEqual(['Supino com halteres', 'Flexão de braço']);
 await order.getByRole('button', { name: 'Descer Supino com halteres' }).press('Enter');
 await expect.poll(names).toEqual(['Flexão de braço', 'Supino com halteres']);
 const from = (await order.locator('.manual-grip').last().boundingBox())!;
 const to = (await order.getByRole('heading').first().boundingBox())!;
 await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
 await page.mouse.down();
 await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
 await page.mouse.up();
 await expect.poll(names).toEqual(['Supino com halteres', 'Flexão de braço']);
 await page.keyboard.press('Escape');
 await expect(wizard(page).getByText(/9–11/)).toBeVisible();
 await next(page);
 await expect.poll(names).toEqual(['Supino com halteres', 'Flexão de braço']);
});

async function savedState(page: Page): Promise<StateV3> {
 return page.evaluate(async () => {
  const { name } = (await indexedDB.databases()).find(entry => entry.name?.startsWith('treino12'))!;
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
   const open = indexedDB.open(name!);
   open.onsuccess = () => resolve(open.result);
   open.onerror = () => reject(open.error);
  });
  try {
   return await new Promise<StateV3>((resolve, reject) => {
    const read = db.transaction('state').objectStore('state').get('active');
    read.onsuccess = () => resolve(read.result);
    read.onerror = () => reject(read.error);
   });
  } finally { db.close(); }
 });
}

for (const theme of ['light', 'dark'] as const) test(`aplica três dias e desfaz no tema ${theme}`, async ({ page }) => {
 test.skip(!enabled, 'Requer build com VITE_MANUAL_PLAN=1');
 await page.emulateMedia({ colorScheme: theme });
 const names = ['Meu treino A', 'Meu treino B', 'Meu treino C'];
 await prepareDays(page, names);
 const before = await savedState(page);
 await addExercise(page, 'supino', 'Supino com halteres');
 await addExercise(page, 'flexao', 'Flexão de braço');
 await capture(page, '07-exercicios', theme);
 await wizard(page).getByText(/Volume semanal ·/).click();
 await capture(page, '07-volume-ao-vivo', theme);
 await wizard(page).getByText(/Volume semanal ·/).click();
 for (const [day, query, name] of [['1', 'stiff', 'Stiff com barra ou halteres'], ['2', 'remada', 'Remada curvada ou apoiada no banco']]) {
  await wizard(page).getByLabel('Treino do dia').selectOption(day);
  await addExercise(page, query, name);
 }
 await next(page);
 await wizard(page).getByLabel('Treino do dia').selectOption('0');
 await capture(page, '08-series-e-repeticoes', theme);
 await wizard(page).getByRole('button', { name: 'Editar séries e repetições de Supino com halteres' }).click();
 await capture(page, '08-editar-series', theme);
 await page.getByRole('dialog', { name: 'Supino com halteres' }).getByRole('button', { name: 'Cancelar' }).click();
 await next(page);
 await capture(page, '09-ordem', theme);
 await next(page);
 await expect(heading(page, 'Revise seu plano')).toBeFocused();
 await expect(wizard(page).getByRole('heading', { name: 'Volume semanal' })).toBeVisible();
 await expect(wizard(page).getByRole('heading', { name: 'Avisos' })).toBeVisible();
 await capture(page, '10-revisao', theme);
 await wizard(page).getByRole('heading', { name: 'Volume semanal' }).evaluate(element => element.scrollIntoView({ block: 'start' }));
 await capture(page, '10-revisao-volume', theme);
 await wizard(page).getByRole('heading', { name: 'Avisos' }).evaluate(element => element.scrollIntoView({ block: 'start' }));
 await capture(page, '10-revisao-avisos', theme);
 await wizard(page).getByRole('button', { name: 'Aplicar plano' }).click();
 await expect(wizard(page)).toHaveCount(0);
 const applied = await savedState(page);
 expect(applied.catalog.plan.order.map(id => applied.catalog.plan.sess[id].name)).toEqual(names);
 expect(applied.settings.sched.filter(day => day.k === 'gym')).toHaveLength(3);
 await page.locator('.ui-toast').getByRole('button', { name: 'Desfazer' }).click();
 await expect.poll(async () => (await savedState(page)).catalog.plan).toEqual(before.catalog.plan);
 const undone = await savedState(page);
 expect(undone.settings.sched).toEqual(before.settings.sched);
 expect(undone.settings.dietTargets).toEqual(before.settings.dietTargets);
 expect(undone.history).toEqual(before.history);
});

test('idade informada abaixo de 14 bloqueia ao pular as metas', async ({ page }) => {
 test.skip(!enabled, 'Requer build com VITE_MANUAL_PLAN=1');
 await begin(page);
 await wizard(page).getByRole('checkbox', { name: 'Nenhuma dessas' }).check();
 await next(page);
 await wizard(page).getByLabel('Idade').fill('13');
 await wizSkip(page);
 await expect(heading(page, 'Ainda não dá para montar seu plano')).toBeFocused();
 await expect(wizard(page).getByText(/Abaixo dos 14 anos/)).toBeVisible();
 await expect(wizard(page).getByRole('button')).toHaveCount(1);
});

// T2: as Boas-vindas v2 (html/r2/03) têm "Eu mesmo monto", que leva às Divisões prontas da aba Treino (ADR 018, revisão da T2).
// Na produção padrão o assistente manual antigo ("Alguma destas situações") continua fora do caminho.
test('produção padrão: Eu mesmo monto leva às Divisões, sem o assistente manual antigo', async ({ page }) => {
 test.skip(enabled, 'Requer build padrão');
 await page.goto('./');
 const bv = page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
 await expect(bv.getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await bv.getByRole('button', { name: /^Eu mesmo monto/ }).click();
 await expect(page).toHaveURL(/#treino\/divisoes$/);
 await expect(heading(page, /Alguma destas situações/)).toHaveCount(0);
});
