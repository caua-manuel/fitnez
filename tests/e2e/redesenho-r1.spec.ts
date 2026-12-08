import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Plan } from '../../src/application/repository';
import { abrirImportacao } from './support/importacao';

const json = (file: string) => JSON.parse(readFileSync(new URL(`../../data/${file}`, import.meta.url), 'utf8'));
const planData = json('plan.json'), diet = json('diet.json'), recipes = json('recipes.json');

const day = '2026-12-04';
const date = new Date(`${day}T12:00:00`);
const ids = ['agach', 'leg', 'bulg', 'stiff', 'pant_pe', 'mesa'];
const names = ['Agachamento com barra', 'Leg press', 'Agachamento búlgaro', 'Stiff com barra', 'Panturrilha em pé', 'Mesa flexora'];
const row = (done = false, kg = done ? '20' : '', reps = done ? '8' : '') => ({ kg, reps, done });
const opts = { name: 'Ver lista do treino', exact: true };
const proceed = (p: Page, n: number) => p.getByRole('button', { name: `Começar série ${n} agora` });
const goList = (p: Page) => p.getByRole('button', opts).click();
const select = async (p: Page, i: number) => { await goList(p); await p.getByRole('button', { name: new RegExp(`^${names[i]}`) }).click(); };
const start = async (p: Page) => { await p.goto(`#treino/R1/executar?dia=${day}`); await expect(p.getByRole('heading', { name: names[0], exact: true })).toBeVisible(); };
const fillDone = async (p: Page, i: number, kg = '20', reps = '8') => {
 await p.getByLabel(`Carga (kg), série ${i}`, { exact: true }).fill(kg);
 await p.getByLabel(`Repetições, série ${i}`, { exact: true }).fill(reps);
 await p.getByRole('button', { name: `Série ${i} concluída`, exact: true }).click();
};

async function seed(page: Page, days: Record<string, unknown> = {}, withoutRest = false, firstName = names[0]!) {
 const plan: Plan = structuredClone(planData.plan);
 plan.sess.R1 = { ...plan.sess.LW!, name: 'Pernas A', ex: ids };
 for (const [i, id] of ids.entries()) {
  const ex = plan.ex[id]!;
  ex.n = i === 0 ? firstName : names[i]!;
  ex.s = Array.isArray(ex.s) ? ex.s.map(() => i === 1 || i === 4 ? 3 : 4) : [4, 4, 4, 4];
  ex.rest = 90;
 }
 if (withoutRest) delete plan.ex.agach!.rest;
 const state = {
  v: 3, revision: 0, catalog: { plan, diet, recipes, revision: 0 },
  settings: { start: '2026-11-30', startConfirmed: true, sched: planData.sched, theme: 'auto' },
  history: { days, measurements: {} }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null,
   prompts: { persistAskedAt: 1, installShownAt: 1 } },
 };
 await page.clock.install({ time: date });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'r1-sintetico.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ v: 3, app: 'treino12', exportedAt: 1, state })) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
}

async function record(page: Page) {
 return page.evaluate(async day => {
  const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12'))!.name!;
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
   const r = indexedDB.open(name); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
  });
  const value = await new Promise((resolve, reject) => {
   const r = db.transaction('state').objectStore('state').get('active'); r.onsuccess = () => resolve(r.result.history.days[day]); r.onerror = () => reject(r.error);
  });
  db.close(); return value as any;
 }, day);
}

test.use({ viewport: { width: 390, height: 844 } });

for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 740 }]) {
 // T2 (R2 seção 0.4): a barra de ações ficou fixa no rodapé ao rolar. O histórico longo continua inteiro e
 // nunca fica coberto: rolado para a vista, ele termina acima da barra de ações.
 test(`execução em ${viewport.width}×${viewport.height}: o histórico longo não fica sob as ações`, async ({ page }) => {
  const exercise = 'Agachamento com barra e pausa no fundo com os pés afastados';
  await page.setViewportSize(viewport);
  await seed(page, { '2026-12-02': { log: { agach: Array.from({ length: 4 }, () => row(true, '12345678.25', '12345678')) } } }, false, exercise);
  await page.goto(`#treino/R1/executar?dia=${day}`);
  await expect(page.getByRole('heading', { name: exercise })).toBeVisible();
  const history = page.locator('.r1-previous');
  const skip = page.getByRole('button', { name: 'Pular exercício' });
  await expect(history).toBeVisible();
  await expect(skip).toBeVisible();
  await history.evaluate(el => el.scrollIntoView({ block: 'center' }));
  const text = (await history.boundingBox())!;
  const action = (await skip.boundingBox())!;
  expect(text.y + text.height).toBeLessThanOrEqual(action.y);
  expect(await history.evaluate(el => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + 4, r.bottom - 2)); })).toBe(true);
  await expect(history).toHaveText('Última vez: 12345678,25 kg × 12345678 · Hoje: subir para 12345683,25 kg');
  const lineHeight = await history.evaluate(el => Number.parseFloat(getComputedStyle(el).lineHeight));
  expect(text.height).toBeGreaterThan(lineHeight);
  await history.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await expect(history).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await skip.click();
  await expect(page.getByRole('heading', { name: names[1], exact: true })).toBeVisible();
 });
}

test('duas séries feitas, terceira pulada e descanso prepara o próximo exercício', async ({ page }) => {
 await seed(page); await start(page);
 await fillDone(page, 1); await proceed(page, 2).click();
 await fillDone(page, 2); await proceed(page, 3).click();
 await page.getByRole('button', { name: 'Opções da série 3' }).click();
 await page.getByRole('menuitem', { name: 'Pular esta série' }).click();
 await expect(page.locator('.r1-skipped')).toContainText('pulada');
 await fillDone(page, 4);
 await expect(page.getByRole('region', { name: 'Próxima série' })).toContainText('Leg press');
 await page.clock.fastForward(95_000);
 await expect(page.getByRole('timer')).toHaveText('0:00');
 await expect(page.getByText('Bora para a série 1', { exact: true })).toBeVisible();
 await proceed(page, 1).click();
 await expect(page.getByRole('heading', { name: 'Leg press', exact: true })).toBeVisible();
 await goList(page); await expect(page.getByRole('button', { name: /^Agachamento com barra/ })).toContainText('Feito');
});

test('pulo de exercício pode ser desfeito pelo aviso', async ({ page }) => {
 await seed(page); await start(page);
 await page.getByRole('button', { name: 'Pular exercício' }).click();
 await expect(page.getByRole('heading', { name: 'Leg press' })).toBeVisible();
 await expect(page.locator('.ui-toast')).toContainText('Exercício pulado.');
 await page.locator('.ui-toast').getByRole('button', { name: 'Desfazer' }).click();
 await expect(page.getByRole('heading', { name: names[0] })).toBeVisible();
 await expect.poll(async () => (await record(page)).workout.skipped).toEqual([]);
});

test('adiar o segundo atualiza lista e segmentos e permite abrir o quinto', async ({ page }) => {
 await seed(page); await start(page); await select(page, 1); await goList(page);
 await page.getByRole('button', { name: 'Fazer depois' }).click();
 await expect(page.locator('.r1-segments span').last()).toHaveAttribute('data-exercise', 'leg');
 await goList(page);
 await expect(page.locator('.r1-list li').last()).toContainText('Ficou para o fim');
 await page.getByRole('button', { name: /^Panturrilha em pé/ }).click();
 await fillDone(page, 1);
 await expect.poll(async () => (await record(page)).log.pant_pe[0].done).toBe(true);
});

test('trocar só hoje mantém a troca no registro do dia', async ({ page }) => {
 await seed(page); await start(page);
 await page.getByRole('button', { name: 'Trocar só hoje' }).click();
 const sheet = page.getByRole('dialog', { name: /Trocar Agachamento/ });
 const item = sheet.locator('.sw-list button').first();
 const name = (await item.innerText()).trim();
 await item.click();
 await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
 await expect.poll(async () => (await record(page)).swaps.agach).toBeTruthy();
});

test('minimizar no descanso mostra a barra na Dieta e volta ao timer', async ({ page }) => {
 await seed(page); await start(page); await fillDone(page, 1);
 await page.getByRole('link', { name: 'Minimizar treino e voltar ao Início' }).click();
 await page.getByRole('link', { name: 'Dieta', exact: true }).click();
 const bar = page.getByRole('link', { name: /Voltar ao treino em andamento/ });
 await expect(bar).toContainText('descanso');
 await page.clock.fastForward(15_000);
 await bar.click();
 await expect(page.getByRole('timer')).toHaveText(/1:1[3-6]/);
});

test('recarregar recupera o exercício, pulo, depois e descanso', async ({ page }) => {
 await seed(page); await start(page);
 await page.getByRole('button', { name: 'Pular exercício' }).click();
 await goList(page); await page.getByRole('button', { name: 'Fazer depois' }).click();
 await fillDone(page, 1);
 await expect.poll(async () => (await record(page)).workout.later).toEqual(['leg']);
 await page.reload();
 await expect(page.getByRole('timer')).toBeVisible();
 await expect(page.getByText('Agachamento búlgaro · série 1 feita', { exact: true })).toBeVisible();
 await goList(page);
 await expect(page.locator('.r1-list li').first()).toContainText('Pulado');
 await expect(page.locator('.r1-list li').last()).toContainText('Depois');
});

test('concluir com motivos, gravar pulos e opinar sem alterar o jiu-jitsu', async ({ page }) => {
 await seed(page, { [day]: { feel: 4 } }); await start(page);
 await fillDone(page, 1); await proceed(page, 2).click();
 await select(page, 1); await goList(page); await page.getByRole('button', { name: 'Fazer depois' }).click();
 await page.getByRole('button', { name: 'Pular exercício' }).click();
 await goList(page); await page.getByRole('button', { name: 'Concluir treino' }).click();
 const dialog = page.getByRole('dialog', { name: 'Concluir o treino?' });
 for (const reason of ['faltam 3 séries', 'não feito', 'ficou para depois', 'pulado']) await expect(dialog).toContainText(reason);
 await expect(dialog.getByRole('button', { name: 'Voltar e terminar' })).toBeFocused();
 await dialog.getByRole('button', { name: 'Concluir assim mesmo' }).click();
 await expect(page.getByRole('heading', { name: 'Treino concluído!' })).toBeVisible();
 await expect(page.getByRole('link', { name: 'Ver detalhes de Pernas A' })).toHaveAttribute('href', '#treino/R1');
 await page.getByRole('button', { name: 'Pesado' }).click();
 await expect.poll(async () => (await record(page)).workouts.R1.feel).toBe('pesado');
 const data = await record(page);
 expect(data.feel).toBe(4);
 expect(data.log.agach.slice(1).every((s: any) => s.skip && !s.done)).toBe(true);
 await page.getByRole('button', { name: 'Pesado' }).click();
 await expect.poll(async () => (await record(page)).workouts.R1.feel).toBeUndefined();
});

test('cancelar remove só o registro parcial', async ({ page }) => {
 const other = { sessionId: 'UA', status: 'done', startedAt: 1, finishedAt: 2, sets: 1, volume: 160 };
 const partial = { sessionId: 'R1', status: 'partial', startedAt: date.getTime(), sets: 0, volume: 0 };
 await seed(page, { [day]: { workout: partial, workouts: { UA: other, R1: partial }, log: { supino: [row(true)], agach: [row(false, '30', '5')] } } });
 await start(page); await goList(page);
 await page.getByRole('button', { name: 'Mais opções do treino' }).click();
 await page.getByRole('menuitem', { name: 'Cancelar treino de hoje' }).click();
 await page.getByRole('button', { name: 'Cancelar treino', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 const data = await record(page);
 expect(data.workouts).toEqual({ UA: other });
 expect(data.log).toEqual({ supino: [row(true)] });
});

test('editar 90 s para 120 s reinicia o anel', async ({ page }) => {
 await seed(page, {}, true); await start(page); await fillDone(page, 1);
 await page.getByRole('button', { name: 'de 1:30' }).click();
 await page.getByLabel('Segundos', { exact: true }).fill('120');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByRole('timer')).toHaveText('2:00');
 await expect(page.getByRole('button', { name: 'de 2:00' })).toBeVisible();
});

test('a lista no descanso aplica os comandos ao exercício indicado como Agora', async ({ page }) => {
 await seed(page, { [day]: { log: { agach: [row(true), row(true), row(true), row()] } } });
 await start(page); await fillDone(page, 4);
 await goList(page);
 const current = page.getByRole('listitem').filter({ hasText: 'Agora' });
 await expect(current).toContainText('Leg press');
 await current.getByRole('button', { name: 'Pular', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Agachamento búlgaro', exact: true })).toBeVisible();
 await expect.poll(async () => (await record(page)).workout.skipped).toEqual(['leg']);
});
