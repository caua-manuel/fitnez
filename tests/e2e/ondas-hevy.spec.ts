import { abrirExercicio, abrirOpcoes, concluir, lista, pedirConclusao, saltarDescanso } from './acoes-execucao-r1';
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Dados inteiramente sintéticos; não representam backup real do usuário.
const json = (f: string) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
const today = () => iso(new Date());
const monday = (day: string) => { const [y, m, d] = day.split('-').map(Number); return addDays(day, -((new Date(y, m - 1, d).getDay() + 6) % 7)); };

function backup(days: Record<string, any> = {}) {
 const plan = json('plan.json');
 const state = {
  v: 3, revision: 0,
  catalog: { plan: plan.plan, diet: json('diet.json'), recipes: json('recipes.json'), revision: 0 },
  settings: { start: monday(today()), sched: plan.sched, theme: 'auto' },
  history: { days, measurements: {} }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null },
 };
 return { v: 3, app: 'treino12', exportedAt: Date.now(), state };
}
async function seed(page: Page, days: Record<string, any> = {}) {
 await page.goto('#perfil'); await page.waitForLoadState('networkidle');
 await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeVisible();
 await page.locator('#backup-cabeca').click(); // seção de backup do Perfil começa recolhida
 await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup(days))) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
 await page.goto('#treino/UA');
 await expect(page.getByRole('heading', { name: 'Upper A', level: 1 })).toBeVisible();
}
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const dayRecord = (page: Page) => page.evaluate(async (day) => {
 const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12'))!.name!;
 const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 const state: any = await new Promise((res, rej) => { const r = db.transaction('state').objectStore('state').get('active'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 db.close();
 return state?.history?.days?.[day] ?? null;
}, today());
/** Id do exercício do plano com este nome (o exercício criado na Biblioteca v2 recebe um id gerado). */
const idDoExercicio = (page: Page, nome: string) => page.evaluate(async (n) => {
 const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12'))!.name!;
 const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 const state: any = await new Promise((res, rej) => { const r = db.transaction('state').objectStore('state').get('active'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 db.close();
 return Object.keys(state.catalog.plan.ex).find(id => state.catalog.plan.ex[id].n === n) ?? null;
}, nome);

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page, context }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 const monitor = (p: Page) => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
 monitor(page); context.on('page', monitor);
 await page.clock.install({ time: new Date() });
});

const prev = (n = 3, kg = '30', reps = '8') => Array.from({ length: n }, () => ({ kg, reps, done: true }));
const lastWeek = () => addDays(today(), -7);
const histUA = () => ({ [lastWeek()]: { over: 'UA', workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 3, volume: 720 }, log: { supino: prev() } } });
async function open(page: Page, days: Record<string, any>) {
 await seed(page, days);
 await page.clock.pauseAt(new Date(Date.now() + 60_000));
 await page.getByRole('link', { name: /Começar treino|Continuar treino/ }).click();
 await expect(page.getByRole('heading', { name: 'Supino com halteres', level: 2 })).toBeVisible();
}
const done = (page: Page, n: number) => page.getByRole('button', { name: `Série ${n} concluída` });

test('Ondas: placeholder com "Antes", ✓ sem digitar e Desfazer; aquecimento A fora do volume', async ({ page }) => {
 await open(page, histUA());
 await expect(page.getByText(/^Última vez: 30 kg × 8\b/).first()).toBeVisible();
 const kg1 = page.getByLabel('Carga (kg), série 1');
 await expect(kg1).toHaveValue('');
 expect(await kg1.getAttribute('placeholder')).toMatch(/^\d/);
 await expect(page.getByRole('button', { name: 'Aquecimento 1 concluída' })).toBeVisible();
 await expect(page.getByText('Aquecimento sugerido: séries leves para preparar o movimento. Não contam no volume.')).toBeVisible();
 await done(page, 1).click();
 await expect(page.locator('.ui-toast')).toContainText(/Registrado [\d,]+ kg × \d+/);
 await saltarDescanso(page);
 await expect(done(page, 1)).toHaveAttribute('aria-pressed', 'true');
 await page.locator('.ui-toast').getByRole('button', { name: 'Desfazer' }).click();
 await expect(done(page, 1)).toHaveAttribute('aria-pressed', 'false');
 await expect.poll(async () => (await dayRecord(page))?.log?.supino?.filter((s: any) => s.done).length ?? 0).toBe(0);
 // Aquecimento: grava com kind 'warm' e não conta como série.
 await page.getByRole('button', { name: 'Aquecimento 1 concluída' }).click();
 await expect.poll(async () => (await dayRecord(page))?.log?.supino?.[0]?.kind).toBe('warm');
 await lista(page).click();
 await expect(concluir(page)).toBeDisabled();
 expect(await noHScroll(page)).toBe(true);
});

test('Ondas: recorde na hora e Concluído com recordes e comparação de volume', async ({ page }) => {
 await open(page, histUA());
 await page.getByLabel('Carga (kg), série 1').fill('40');
 await page.getByLabel('Repetições, série 1').fill('6');
 await done(page, 1).click();
 await saltarDescanso(page);
 await expect(page.locator('.ex-pr')).toHaveText('Recorde de carga: 40 kg × 6');
 await pedirConclusao(page);
 await page.getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Treino concluído!' })).toBeVisible();
 await expect(page.getByRole('listitem', { name: /Recordes de hoje: Supino com halteres 40 kg/ })).toBeVisible();
 await expect(page.locator('.r1-record')).toContainText('Supino com halteres');
 await expect(page.locator('.r1-record')).toContainText('40 kg');
 await expect(page.getByText(/% em relação à última vez/)).toBeVisible();
});

test('Ondas: página do exercício com instruções, recordes, histórico e nota fixa', async ({ page }) => {
 await open(page, histUA());
 // ADR 011, 2.3: o nome abre o histórico rápido; a página completa fica no menu do exercício.
 await abrirOpcoes(page);
 await page.getByRole('menuitem', { name: 'Ver exercício' }).click();
 // A página do exercício é carregada sob demanda (Suspense); com o relógio parado, o React só revela o conteúdo
 // depois do próprio intervalo de espera, então o relógio anda 1 s (o usuário real não percebe a espera).
 await page.clock.runFor(1_000);
 const dlg = page.getByRole('dialog', { name: 'Supino com halteres' });
 await expect(dlg.getByRole('heading', { name: 'Como fazer' })).toBeVisible();
 await expect(dlg.getByRole('heading', { name: 'Melhores marcas' })).toBeVisible();
 await expect(dlg.getByText('30 kg × 8')).toBeVisible();
 await expect(dlg.getByRole('heading', { name: 'Histórico' })).toBeVisible();
 await dlg.getByRole('button', { name: 'Adicionar nota' }).click();
 await dlg.getByLabel('Nota fixa').fill('Banco na posição 4');
 await dlg.getByRole('button', { name: 'Salvar nota' }).click();
 await expect(dlg.getByText('Banco na posição 4')).toBeVisible();
 await dlg.getByRole('button', { name: 'Fechar' }).click();
 await expect(page.locator('.r1-exercise-name').getByText('Banco na posição 4')).toBeVisible();
});

test('Ondas: calculadora de anilhas só em exercício com barra', async ({ page }) => {
 await open(page, {});
 await abrirOpcoes(page);
 await expect(page.getByRole('menuitem', { name: 'Calcular anilhas' })).toHaveCount(0);
 await page.keyboard.press('Escape');
 await page.keyboard.press('Escape');
 await abrirExercicio(page, 2);
 await abrirOpcoes(page);
 await page.getByRole('menuitem', { name: 'Calcular anilhas' }).click();
 const dlg = page.getByRole('dialog', { name: 'Anilhas' });
 await dlg.getByLabel('Carga total (kg)').fill('62,5');
 await expect(dlg.getByRole('status')).toHaveText('Cada lado: 20 + 1,25 (barra 20 kg)');
 await dlg.getByRole('button', { name: '20 kg', exact: true }).last().click(); // desmarca a anilha de 20
 await expect(dlg.getByRole('status')).toContainText('Cada lado: 15 + 5 + 1,25');
 await dlg.getByLabel('Carga total (kg)').fill('15');
 await expect(dlg.getByRole('status')).toHaveText('Carga menor que a barra');
});

test('Ondas: trocar exercício só hoje', async ({ page }) => {
 await open(page, {});
 await abrirOpcoes(page);
 await page.getByRole('menuitem', { name: 'Trocar exercício só hoje' }).click();
 const dlg = page.getByRole('dialog', { name: /Trocar Supino com halteres só hoje/ });
 await expect(dlg.getByRole('button', { name: 'Ver mais do mesmo grupo' })).toHaveCount(0);
 const first = dlg.locator('.sw-list button').first();
 const name = (await first.textContent())!;
 await first.click();
 await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
 await expect(page.getByText(/no lugar de Supino com halteres/)).toBeVisible();
 await expect.poll(async () => (await dayRecord(page))?.swaps?.supino).toBeTruthy();
});

test.describe('mais trocas em 390 × 844', () => {
 test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
 for (const theme of ['light', 'dark'] as const) {
  test(`cria exercício, troca e desfaz no tema ${theme}`, async ({ page }) => {
   await page.emulateMedia({ colorScheme: theme });
   await seed(page);
   // T1.1: o exercício é criado pela Biblioteca v2 (r5/05), a partir do Editar v2.
   await page.goto('#treino/LW/editar');
   await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click();
   await page.getByRole('button', { name: 'Criar exercício', exact: true }).click();
   const criar = page.getByRole('dialog', { name: 'Criar exercício' });
   await criar.getByLabel('Nome do exercício').fill('Meu supino');
   await criar.getByRole('radio', { name: 'Peito', exact: true }).click();
   await criar.getByRole('button', { name: 'Criar e marcar', exact: true }).click();
   await page.getByRole('button', { name: 'Adicionar 1', exact: true }).click();
   await page.getByRole('button', { name: 'Salvar', exact: true }).click();
   await expect(page.locator('.td-nome', { hasText: /^Meu supino$/ })).toBeVisible();
   await page.goto('#treino/UA/executar');
   const openSwap = async (name: string) => {
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    await abrirOpcoes(page);
    await page.getByRole('menuitem', { name: 'Trocar exercício só hoje' }).click();
   };
   await openSwap('Supino com halteres');
   const sheet = page.getByRole('dialog', { name: /Trocar Supino com halteres só hoje/ });
   const more = sheet.getByRole('button', { name: 'Ver mais do mesmo grupo' });
   await more.click();
   const option = sheet.getByRole('button', { name: 'Meu supino' });
   await expect(option).toBeFocused();
   expect((await option.boundingBox())?.height).toBeGreaterThanOrEqual(44);
   expect(await noHScroll(page)).toBe(true);
   await page.screenshot({ path: `capturas/troca/mais-${theme}.png` });
   await sheet.getByRole('button', { name: 'Voltar', exact: true }).click();
   await expect(more).toBeFocused();
   await page.screenshot({ path: `capturas/troca/curada-${theme}.png` });
   await page.keyboard.press('Escape');
   await expect(sheet).toHaveCount(0);
   await openSwap('Supino com halteres');
   await more.click();
   await option.press('Enter');
   await expect(page.getByRole('heading', { name: 'Meu supino', level: 2 })).toBeVisible();
   const meuSupino = await idDoExercicio(page, 'Meu supino');
   expect(meuSupino).toBeTruthy();
   await expect.poll(async () => (await dayRecord(page))?.swaps?.supino).toBe(meuSupino);
   await openSwap('Meu supino');
   await sheet.getByRole('button', { name: 'Voltar ao original' }).click();
   await expect(page.getByRole('heading', { name: 'Supino com halteres', level: 2 })).toBeVisible();
   await expect.poll(async () => (await dayRecord(page))?.swaps?.supino).toBeUndefined();
  });
 }
});

test('Ondas: séries por grupo na semana na Evolução', async ({ page }) => {
 await seed(page, { [today()]: { over: 'UA', workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 3, volume: 720 }, log: { supino: prev() } } });
 await page.goto('#evolucao/mais'); /* T5: a Evolução antiga virou 'Mais dados da Evolução' (Perfil > Mais) */
 const card = page.locator('section', { has: page.getByRole('heading', { name: /Séries por grupo na semana 1/ }) });
 await expect(card).toBeVisible();
 await expect(card.getByText('Peito')).toBeVisible();
 await expect(card.getByText('Faixa de referência para sua experiência.', { exact: false })).toBeVisible();
});
