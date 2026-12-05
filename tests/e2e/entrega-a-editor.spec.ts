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
}
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const stored = (page: Page) => page.evaluate(async () => {
 const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12'))!.name!;
 const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 const state: any = await new Promise((res, rej) => { const r = db.transaction('state').objectStore('state').get('active'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 db.close();
 return state;
});

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page, context }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 const monitor = (p: Page) => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
 monitor(page); context.on('page', monitor);
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem exceções nem erros de console').toEqual([]); });

// T1.1: os testes do Editor antigo foram reescritos para o Editar v2 (r2/06) e a Biblioteca v2 (r5/05).
// Treino novo: "+ Novo treino" → nome → Biblioteca → "Criar exercício" → Adicionar → Salvar (descanso pela regra do plano).
async function criarTreino(page: Page, nome: string) {
 await page.goto('#treino/_/novo');
 await page.getByLabel('Nome do treino').fill(nome);
 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click();
 await page.getByRole('button', { name: 'Criar exercício', exact: true }).click();
 const folha = page.getByRole('dialog', { name: 'Criar exercício' });
 await folha.getByLabel('Nome do exercício').fill('Remada de teste');
 await folha.getByRole('radio', { name: 'Costas', exact: true }).click();
 await folha.getByRole('button', { name: 'Criar e marcar', exact: true }).click();
 await page.getByRole('button', { name: 'Adicionar 1', exact: true }).click();
 await expect(page.getByRole('button', { name: 'Remada de teste: mais opções' })).toBeVisible();
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByRole('heading', { name: nome, level: 1 })).toBeVisible();
}
const cartaoMenu = (page: Page, nome: string) => page.getByRole('button', { name: `Mais opções de ${nome}`, exact: true });
async function apagarTreino(page: Page, nome: string) {
 await page.goto('#treino');
 await cartaoMenu(page, nome).click();
 await page.getByRole('dialog', { name: nome }).getByRole('button', { name: 'Apagar', exact: true }).click();
}

test('Editor: criar treino com exercício de 90 s e a execução usa o timer de 90 s', async ({ page }) => {
 await seed(page);
 await criarTreino(page, 'Treino de teste');
 // O exercício novo vem com o descanso da regra do plano; "Avançado" ajusta para 90 s.
 await page.getByRole('link', { name: 'Editar', exact: true }).click();
 await page.getByRole('button', { name: 'Avançado: descanso e semanas' }).click();
 const descanso = page.locator('.ve-av-item').filter({ hasText: 'Remada de teste' });
 for (let i = 0; i < 12 && !/1 min 30 s/.test(await descanso.locator('.v2-contador').first().innerText()); i++) await page.getByRole('button', { name: 'Mais descanso em Remada de teste' }).click();
 await expect(descanso.locator('.v2-contador').first()).toContainText('1 min 30 s');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await page.getByRole('link', { name: 'Começar treino' }).click();
 await expect(page.getByRole('heading', { name: 'Remada de teste', level: 2 })).toBeVisible();
 await page.getByLabel('Carga (kg), série 1').fill('20'); await page.getByLabel('Repetições, série 1').fill('10');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await expect(page.getByRole('timer')).toHaveText(/1:30/);
});

test('Editor: editar o descanso de um exercício existente e a execução usa o novo valor', async ({ page }) => {
 await seed(page);
 await page.goto('#treino/UA/exercicio/supino');
 await expect(page.getByLabel('Descanso entre séries (segundos)')).toHaveValue('150');
 await page.getByRole('button', { name: 'Diminuir descanso' }).click();
 await expect(page.getByLabel('Descanso entre séries (segundos)')).toHaveValue('135');
 await page.getByLabel('Descanso entre séries (segundos)').fill('45');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/UA\/editar$/);
 await expect(page.getByRole('status').filter({ hasText: 'Exercício salvo' })).toBeVisible();
 await page.goto('#treino/UA/executar?dia=' + today());
 await page.getByLabel('Carga (kg), série 1').fill('30'); await page.getByLabel('Repetições, série 1').fill('8');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await expect(page.getByRole('timer')).toHaveText(/0:45/);
});

test('Editor: validação mostra erro em português e preserva a entrada', async ({ page }) => {
 await seed(page);
 await page.goto('#treino/UA/exercicio/supino');
 await page.getByLabel('Nome do exercício').fill('');
 await page.getByLabel('Descanso entre séries (segundos)').fill('1,5');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByText('Informe o nome do exercício.')).toBeVisible();
 await expect(page.getByText(/Use só números inteiros/)).toBeVisible();
 await expect(page.getByLabel('Descanso entre séries (segundos)')).toHaveValue('1,5');
 await expect(page.getByLabel('Nome do exercício')).toHaveAttribute('aria-invalid', 'true');
});

test('Editor: apagar treino com confirmação e Desfazer devolve o treino', async ({ page }) => {
 await seed(page);
 await criarTreino(page, 'Treino de teste');
 await apagarTreino(page, 'Treino de teste');
 const dialog = page.getByRole('dialog', { name: 'Apagar Treino de teste?' });
 await expect(dialog).toContainText('O histórico dos dias em que você treinou fica guardado');
 await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused();
 await dialog.getByRole('button', { name: 'Apagar treino' }).click();
 await expect(page).toHaveURL(/#treino$/);
 await expect(cartaoMenu(page, 'Treino de teste')).toHaveCount(0);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(cartaoMenu(page, 'Treino de teste')).toBeVisible();
 expect(Object.values((await stored(page)).catalog.plan.sess).map((s: any) => s.name)).toContain('Treino de teste');
});

test('Editor: apagar Upper A mantém o histórico e o exercício no catálogo; o Detalhe de outro treino não quebra', async ({ page }) => {
 const past = addDays(today(), -3);
 const rows = [1, 2].map(() => ({ kg: '30', reps: '8', done: true }));
 const days = { [past]: { log: { supino: rows, orfao: rows }, workout: { sessionId: 'UB', startedAt: 1, finishedAt: 2, status: 'done', sets: 4, volume: 960 } } };
 await seed(page, days);
 await apagarTreino(page, 'Upper A');
 await page.getByRole('dialog').getByRole('button', { name: 'Apagar treino' }).click();
 await expect(page).toHaveURL(/#treino$/);
 await expect.poll(async () => (await stored(page)).catalog.plan.sess.UA).toBeUndefined();
 const st = await stored(page);
 expect(st.catalog.plan.ex.supino).toBeTruthy();
 expect(st.history.days[past].log.supino).toHaveLength(2);
 expect(st.history.days[past].log.orfao).toHaveLength(2);
 await page.goto('#treino/UB');
 await expect(page.getByRole('heading', { name: 'Upper B', level: 1 })).toBeVisible();
 await expect(page.getByRole('list', { name: 'Exercícios do treino' }).getByRole('listitem')).toHaveCount(11);
});

test('Editor: remover exercício do treino com Desfazer e reordenar pelo menu', async ({ page }) => {
 await seed(page);
 await page.goto('#treino/UA/editar');
 const items = page.locator('.ve-card');
 const supino = page.getByRole('button', { name: 'Supino com halteres: mais opções' });
 await expect(items.first()).toContainText('Supino com halteres');
 await supino.click();
 await page.getByRole('dialog').getByRole('button', { name: 'Mover para baixo', exact: true }).click();
 await expect(items.nth(1)).toContainText('Supino com halteres');
 await expect(supino).toBeFocused();
 await supino.click();
 await page.getByRole('dialog').getByRole('button', { name: 'Mover para cima', exact: true }).click();
 await expect(items.first()).toContainText('Supino com halteres');
 // Remover só vale ao salvar: Cancelar devolve tudo.
 await page.getByRole('button', { name: 'Remover Supino com halteres', exact: true }).click();
 await expect(items).toHaveCount(9);
 await page.getByRole('link', { name: 'Cancelar', exact: true }).click();
 await page.getByRole('link', { name: 'Editar', exact: true }).click();
 await expect(items).toHaveCount(10);
 await page.getByRole('button', { name: 'Remover Supino com halteres', exact: true }).click();
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 const linhas = page.getByRole('list', { name: 'Exercícios do treino' }).getByRole('listitem');
 await expect(linhas).toHaveCount(9);
 expect((await stored(page)).catalog.plan.ex.supino).toBeTruthy();
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(linhas).toHaveCount(10);
 await expect(linhas.first()).toContainText('Supino com halteres');
});

test('Editor: adicionar exercício existente do catálogo', async ({ page }) => {
 await seed(page);
 await criarTreino(page, 'Treino de teste');
 await page.getByRole('link', { name: 'Editar', exact: true }).click();
 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click();
 await page.getByRole('searchbox', { name: 'Buscar exercício' }).fill('face pull');
 await page.getByRole('button', { name: /^Face pull/ }).first().click();
 await page.getByRole('button', { name: 'Adicionar 1', exact: true }).click();
 await expect(page.locator('.ve-card')).toHaveCount(2);
 await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('Editor: nome de 80 caracteres não gera rolagem horizontal', async ({ page }) => {
 await seed(page);
 const nome = 'N' + 'x'.repeat(79);
 await criarTreino(page, nome);
 expect(await noHScroll(page)).toBe(true);
 await page.getByRole('link', { name: 'Editar', exact: true }).click();
 expect(await noHScroll(page)).toBe(true);
 await page.goto('#treino');
 await expect(cartaoMenu(page, nome)).toBeVisible();
 expect(await noHScroll(page)).toBe(true);
 await page.goto('#treino/_/novo');
 expect(await noHScroll(page)).toBe(true);
});

test('Editor: trocar o plano por uma divisão pronta (no lugar de "Restaurar treinos originais") preserva o histórico e dá para desfazer', async ({ page }) => {
 const past = addDays(today(), -3);
 await seed(page, { [past]: { log: { supino: [{ kg: '30', reps: '8', done: true }] }, workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 240 } } });
 await criarTreino(page, 'Treino de teste');
 await page.goto('#treino/divisoes');
 await page.getByRole('radio', { name: /^Upper \/ Lower,/ }).click();
 await page.getByRole('button', { name: 'Usar Upper / Lower', exact: true }).click();
 await page.goto('#treino/semana');
 await page.getByRole('link', { name: 'Revisar plano', exact: true }).click();
 await page.getByRole('button', { name: 'Salvar plano', exact: true }).click();
 const folha = page.getByRole('dialog');
 await folha.getByLabel('Nenhuma dessas', { exact: true }).check();
 await folha.getByRole('button', { name: 'Salvar plano', exact: true }).click();
 await expect(page).toHaveURL(/#treino$/);
 await expect(cartaoMenu(page, 'Treino de teste')).toHaveCount(0);
 expect((await stored(page)).history.days[past].log.supino).toHaveLength(1);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(cartaoMenu(page, 'Treino de teste')).toBeVisible();
 await expect(cartaoMenu(page, 'Upper A')).toBeVisible();
});

test('Editor: treino criado confirma "Treino criado" e oferece Começar treino', async ({ page }) => {
 await seed(page);
 await criarTreino(page, 'Treino de braço');
 await expect(page.getByText('Treino criado').first()).toBeVisible();
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveAttribute('href', /#treino\/[^/]+\/executar\?dia=/);
});

test('Editor: salvar dados do treino confirma "Treino salvo"', async ({ page }) => {
 await seed(page);
 await page.goto('#treino/UA/editar');
 await page.getByLabel('Nome do treino').fill('Upper A renomeado');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Upper A renomeado', level: 1 })).toBeVisible();
 await expect(page.getByText(/^Treino salvo/).first()).toBeVisible();
});
