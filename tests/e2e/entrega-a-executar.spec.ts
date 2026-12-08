import { abrirExercicio, abrirOpcoes, conferirPosicao, concluir, lista, minimizar, pedirConclusao, retomar, saltarDescanso, serieMenu } from './acoes-execucao-r1';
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

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page, context }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 const monitor = (p: Page) => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
 monitor(page); context.on('page', monitor);
 await page.clock.install({ time: new Date() });
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem exceções nem erros de console').toEqual([]); });

const kg = (page: Page, n: number) => page.getByLabel(`Carga (kg), série ${n}`);
const reps = (page: Page, n: number) => page.getByLabel(`Repetições, série ${n}`);
const done = (page: Page, n: number) => page.getByRole('button', { name: `Série ${n} concluída` });

async function start(page: Page, days: Record<string, any> = {}) {
 await seed(page, days);
 await page.clock.pauseAt(new Date(Date.now() + 60_000));
 await page.getByRole('link', { name: /Começar treino|Continuar treino/ }).click();
 await expect(page).toHaveURL(/#treino\/UA\/executar\?dia=/);
 await expect(page.getByRole('heading', { name: 'Supino com halteres', level: 2 })).toBeVisible();
}

test('Executar: série 1 inicia o descanso de 150 s e +15, −15 e Pular funcionam', async ({ page }) => {
 await start(page);
 await conferirPosicao(page, 1);
 await expect(page.getByText('Última vez: sem registro', { exact: true }).first()).toBeVisible();
 await expect(kg(page, 1)).toHaveAttribute('inputmode', 'decimal');
 await expect(reps(page, 1)).toHaveAttribute('inputmode', 'numeric'); // ADR 011, 2.2: repetições sem vírgula
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 const timer = page.getByRole('timer');
 await expect(timer).toHaveText(/2:30/);
 await page.getByRole('button', { name: 'Somar 15 segundos' }).click();
 await expect(timer).toHaveText(/2:45/);
 await page.getByRole('button', { name: 'Tirar 15 segundos' }).click();
 await page.getByRole('button', { name: 'Tirar 15 segundos' }).click();
 await expect(timer).toHaveText(/2:15/);
 await page.clock.runFor(5_000);
 await expect(timer).toHaveText(/2:10/);
 await page.getByRole('button', { name: 'Pular descanso' }).click();
 await expect(page.getByRole('timer')).toHaveCount(0);
 expect(await noHScroll(page)).toBe(true);
});

test('Executar: série 2 com campos vazios herda os valores da anterior em um toque', async ({ page }) => {
 await start(page);
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 await saltarDescanso(page);
 await expect(kg(page, 2)).toHaveValue('');
 await done(page, 2).click();
 await saltarDescanso(page);
 await expect(kg(page, 2)).toHaveValue('30');
 await expect(reps(page, 2)).toHaveValue('8');
 await expect(page.getByRole('button', { name: 'Série 2 concluída' })).toHaveAttribute('aria-pressed', 'true');
});

test('Executar: sair no meio e voltar mostra Continuar treino com tudo preservado', async ({ page }) => {
 await start(page, { [today()]: { over: 'UA' } }); // força Upper A hoje, para o Início oferecer o treino
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 await expect(page.getByRole('timer')).toBeVisible();
 await page.clock.resume(); // T2: o Início v2 chega por import() com Suspense, que usa timer
 await minimizar(page).click();
 await expect(page).toHaveURL(/#inicio$/);
 await expect.poll(async () => (await dayRecord(page))?.workout?.status).toBe('partial');
 await page.getByRole('link', { name: 'Continuar treino' }).click();
 await expect(page.getByRole('timer')).toBeVisible();
 await saltarDescanso(page);
 await expect(kg(page, 1)).toHaveValue('30');
 await expect(reps(page, 1)).toHaveValue('8');
 await expect(page.getByRole('button', { name: 'Série 1 concluída' })).toHaveAttribute('aria-pressed', 'true');
 const rec = await dayRecord(page);
 expect(rec.log.supino[0]).toMatchObject({ kg: '30', reps: '8', done: true });
});

test('Executar: recarregar durante o descanso retoma o tempo restante', async ({ page }) => {
 await start(page);
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 await expect(page.getByRole('timer')).toHaveText(/2:30/);
 await page.clock.runFor(30_000);
 await expect(page.getByRole('timer')).toHaveText(/2:00/);
 await expect.poll(async () => (await dayRecord(page))?.workout?.status).toBe('partial');
 await page.clock.runFor(20_000);
 await page.reload();
 await expect(page.getByText('Supino com halteres · série 1 feita', { exact: true })).toBeVisible();
 const text = (await page.getByRole('timer').textContent()) ?? '';
 const [m, s] = text.match(/(\d+):(\d{2})/)!.slice(1).map(Number);
 expect(m * 60 + s).toBeLessThanOrEqual(100);
 expect(m * 60 + s).toBeGreaterThan(60);
});

test('Executar: Adicionar série cria uma série extra', async ({ page }) => {
 await start(page);
 await expect(page.getByRole("button", { name: /Série [0-9] concluída/ })).toHaveCount(4);
 await serieMenu(page).click();
 await page.getByRole('menuitem', { name: 'Adicionar série' }).click();
 await expect(page.getByRole("button", { name: /Série [0-9] concluída/ })).toHaveCount(5);
 await expect(kg(page, 5)).toBeVisible();
});

test('Executar: Concluir treino grava os campos e mostra o resumo real', async ({ page }) => {
 await start(page);
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 await saltarDescanso(page);
 await done(page, 2).click();
 await saltarDescanso(page);
 await abrirExercicio(page, 2);
 await conferirPosicao(page, 2);
 await kg(page, 1).fill('20'); await reps(page, 1).fill('10,5');
 await done(page, 1).click();
 await pedirConclusao(page);
 await page.getByRole('dialog', { name: 'Concluir o treino?' }).getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/UA\/concluido\?dia=/);
 await expect(page.getByRole('heading', { name: 'Treino concluído!' })).toBeVisible();
 const stats = page.getByRole('list', { name: 'Resumo do treino' });
 await expect(stats.getByRole('listitem').filter({ hasText: 'Exercícios' })).toContainText('2 de 10');
 await expect(stats.getByRole('listitem').filter({ hasText: 'Séries' })).toContainText(/3 de \d+/);
 await expect(stats).toContainText('Tempo');
 await expect(page.getByText('Total levantado')).toBeVisible();
 await expect(page.getByText(/(?:^|\D)690\s*kg/)).toBeVisible();
 const rec = await dayRecord(page);
 expect(rec.workout).toMatchObject({ sessionId: 'UA', status: 'done', sets: 3, volume: 690 });
 expect(typeof rec.workout.finishedAt).toBe('number');
 expect(rec.acts.gym).toBe(true);
 expect(rec.log.supino[1]).toMatchObject({ kg: '30', reps: '8', done: true });
 expect(await noHScroll(page)).toBe(true);
 await expect(page.getByRole('link', { name: 'Pronto' })).toBeVisible();
 await expect(page.getByRole('link', { name: 'Ver detalhes de Upper A' })).toBeVisible();
 await expect(page.getByRole('link', { name: 'Ver detalhes de Upper A' })).toHaveAttribute('href', '#treino/UA');
});

test('Executar: retomar abre no primeiro exercício incompleto', async ({ page }) => {
 const rows = [1, 2, 3, 4].map(() => ({ kg: '30', reps: '8', done: true }));
 await seed(page, { [today()]: { over: 'UA', workout: { sessionId: 'UA', startedAt: 1, status: 'partial', sets: 4, volume: 960 }, log: { supino: rows } } });
 await page.clock.pauseAt(new Date(Date.now() + 60_000));
 await page.getByRole('link', { name: 'Continuar treino' }).click();
 await conferirPosicao(page, 2);
 await expect(page.getByRole('heading', { name: 'Remada curvada ou apoiada no banco', level: 2 })).toBeVisible();
});

test('Executar: série concluída com campos vazios grava o placeholder da série anterior', async ({ page }) => {
 await start(page);
 await kg(page, 1).fill('70'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 await saltarDescanso(page);
 await done(page, 2).click();
 await expect(page.locator('.ui-toast')).toContainText('Registrado 70 kg × 8');
 await saltarDescanso(page);
 await expect(kg(page, 2)).toHaveValue('70');
});

test('Executar: Concluir treino com exercícios intocados pede confirmação', async ({ page }) => {
 await start(page);
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 await pedirConclusao(page);
 const dialog = page.getByRole('dialog', { name: 'Concluir o treino?' });
 // T5.5: regra única de exercício feito (pelo menos 1 série concluída), a mesma do Treino concluído.
 await expect(dialog).toContainText('Você fez 1 de 10 exercícios.');
 await expect(dialog).toContainText('faltam 3 séries');
 await expect(dialog).toContainText('não feito');
 await dialog.getByRole('button', { name: 'Voltar e terminar' }).click();
 await expect(dialog).toHaveCount(0);
 await expect(page).toHaveURL(/executar/);
 await pedirConclusao(page);
 await page.getByRole('dialog').getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/UA\/concluido\?dia=/);
});

test('Executar: rótulo da série é estável e o estado fica em aria-pressed', async ({ page }) => {
 await start(page);
 const check = done(page, 1);
 await expect(check).toHaveAttribute('aria-pressed', 'false');
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await check.click();
 await saltarDescanso(page);
 await expect(page.getByRole('button', { name: 'Série 1 concluída' })).toHaveAttribute('aria-pressed', 'true');
 await expect(page.getByRole('button', { name: /Reabrir/ })).toHaveCount(0);
 await abrirOpcoes(page);
 await expect(page.getByRole('menuitem', { name: 'Pausar cronômetro', exact: true })).toBeVisible();
 await expect(page.getByRole('menuitem', { name: 'Retomar cronômetro', exact: true })).toHaveCount(0);
});

test('Executar: 320x640, o descanso permite voltar aos campos e adicionar série sem sobreposição', async ({ page }) => {
 await page.setViewportSize({ width: 320, height: 640 });
 await start(page);
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 await expect(page.getByRole('timer')).toBeVisible();
 const footer = page.locator('.r1-execution .r1-bottom');
 expect(await noHScroll(page)).toBe(true);
 // Fase 3: os botões do descanso são falados por extenso (o texto visível continua −15 s, +15 s e Pular).
 for (const name of ['Tirar 15 segundos', 'Somar 15 segundos', 'Pular descanso', 'Começar série 2 agora']) {
  const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
 }
 await page.getByRole('button', { name: 'Começar série 2 agora' }).click();
 await expect(page.getByRole('timer')).toHaveCount(0);
 expect(await noHScroll(page)).toBe(true);
 await lista(page).click();
 const concluirBox = (await concluir(page).boundingBox())!;
 expect(concluirBox.height).toBeGreaterThanOrEqual(48);
 expect(concluirBox.x + concluirBox.width).toBeLessThanOrEqual(320);
 await page.getByRole('button', { name: 'Fechar lista e voltar ao exercício' }).click();
 const clear = async (loc: ReturnType<Page['locator']>) => {
  const top = (await footer.boundingBox())!.y;
  const b = (await loc.boundingBox())!;
  expect(b.y + b.height, 'acima do rodapé').toBeLessThanOrEqual(top + 0.5);
  expect(b.y).toBeGreaterThanOrEqual(0);
  await expect(loc).toBeInViewport({ ratio: 1 });
 };
 await reps(page, 2).focus(); // primeiro campo vazio, focado por teclado
 await expect(reps(page, 2)).toBeFocused();
 await clear(reps(page, 2));
 await reps(page, 4).focus(); // última série, mais perto do rodapé
 await clear(reps(page, 4));
 await serieMenu(page).click();
 const add = page.getByRole('menuitem', { name: 'Adicionar série' });
 await add.scrollIntoViewIfNeeded();
 await clear(add);
 await add.click();
 await expect(kg(page, 5)).toBeAttached();
 await kg(page, 5).focus();
 await clear(kg(page, 5));
});

test('Executar: concluir Upper A e depois registrar Upper B no mesmo dia mantém os dois', async ({ page }) => {
 await start(page);
 await kg(page, 1).fill('30'); await reps(page, 1).fill('8');
 await done(page, 1).click();
 await pedirConclusao(page);
 await page.getByRole('dialog', { name: 'Concluir o treino?' }).getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/UA\/concluido\?dia=/);
 // Segundo treino do dia (Upper B não repete exercícios do Upper A).
 await page.goto(`#treino/UB/executar?dia=${today()}`);
 await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
 const ex = page.getByLabel(/^Repetições, série 1$/);
 await ex.fill('10');
 const carga = page.getByLabel(/^Carga \(kg\), série 1$/);
 if (await carga.count()) await carga.fill('20');
 await done(page, 1).click();
 await pedirConclusao(page);
 const dlg = page.getByRole('dialog', { name: 'Concluir o treino?' });
 if (await dlg.count()) await dlg.getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/UB\/concluido\?dia=/);
 const rec = await dayRecord(page);
 expect(rec.workouts.UA).toMatchObject({ status: 'done', sets: 1 });
 expect(rec.workouts.UB).toMatchObject({ status: 'done', sets: 1 });
 await page.clock.resume(); // o Detalhe v2 chega por import() com Suspense, que usa timer
 await page.reload();
 for (const id of ['UA', 'UB']) {
  await page.goto(`#treino/${id}`);
  await expect(page.getByRole('link', { name: 'Refazer hoje' })).toBeVisible(); // T1.1, resposta 5: o Detalhe de um treino feito hoje oferece "Refazer hoje"
 }
 const after = await dayRecord(page);
 expect(after.workouts.UA.status).toBe('done');
});

test('Executar: Continuar treino volta ao exercício em que a pessoa estava', async ({ page }) => {
 await start(page);
 await abrirExercicio(page, 2);
 await abrirExercicio(page, 3);
 await conferirPosicao(page, 3);
 await minimizar(page).click();
 await retomar(page).click();
 await conferirPosicao(page, 3);
});

test('Executar: ao iniciar um treino com exercícios que já têm séries hoje, avisa sem apagar nada', async ({ page }) => {
 const rows = [{ kg: '30', reps: '8', done: true }];
 await seed(page, { [today()]: { log: { supino: rows }, workouts: { UB: { sessionId: 'UB', startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 240 } }, workout: { sessionId: 'UB', startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 240 }, acts: { gym: true } } });
 await page.goto(`#treino/UA/executar?dia=${today()}`);
 await expect(page.getByText('Estes exercícios já têm séries registradas hoje:')).toBeVisible();
 await expect(page.getByRole('note')).toContainText('Supino com halteres');
 const rec = await dayRecord(page);
 expect(rec.log.supino).toEqual(rows);
 expect(rec.workouts.UB.status).toBe('done');
});
