import { pedirConclusao, saltarDescanso } from './acoes-execucao-r1';
import { abrirPerguntas, pa, pergunta } from './acoes-primeiro-acesso';
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { abrirImportacao } from './support/importacao';

// "Hoje" em 3 segundos, treino livre, atalhos do PWA, voltar no assistente e assistente offline. Dados sintéticos.
const json = (f: string) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
const START = '2026-10-19'; // segunda; 2026-11-11 (quarta) = semana 4 (leve), dia de Upper A
const backupFull = (days: Record<string, any>, settings: Record<string, any> = {}) => {
 const plan = json('plan.json');
 return { v: 3, app: 'treino12', exportedAt: Date.now(), state: {
  v: 3, revision: 0,
  catalog: { plan: plan.plan, diet: json('diet.json'), recipes: json('recipes.json'), revision: 0 },
  settings: { start: START, startConfirmed: true, sched: plan.sched, theme: 'auto', ...settings },
  history: { days, measurements: {} }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null },
 } };
};
async function state(page: Page): Promise<any> {
 return page.evaluate(async () => {
  const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12:'))!.name!;
  const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const s: any = await new Promise((res, rej) => { const r = db.transaction('state').objectStore('state').get('active'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  db.close(); return s;
 });
}
async function seed(page: Page, full: object) {
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(full)) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
 await page.goto('#inicio'); await page.reload();
 // T2: o h1 do Início v2 é a saudação do desenho (html/r2/01).
 await expect(page.locator('main h1.ini-h1')).toBeVisible();
}
// Atrasa de forma determinística a gravação do estado no IndexedDB (a transação segue viva com leituras encadeadas).
const slowWrites = (page: Page, ms: number) => page.addInitScript(delay => {
 const orig = IDBObjectStore.prototype.put;
 (IDBObjectStore.prototype as any).put = function (this: IDBObjectStore, ...a: any[]) {
  if (this.name !== 'state') return (orig as any).apply(this, a);
  const store = this; const end = performance.now() + delay;
  const spin = () => { if (performance.now() >= end) { (orig as any).apply(store, a); return; } store.get('active').onsuccess = spin; };
  spin(); return {} as any;
 };
}, ms);
// A série 1 do supino de 2026-11-11 já está gravada como concluída?
const serieGravada = async (page: Page) => (await state(page)).history?.days?.['2026-11-11']?.log?.supino?.[0]?.done === true;

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 page.on('pageerror', e => errors.push(e.message));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem erros de console').toEqual([]); });

// T2: o cartão Hoje do desenho (html/r2/01) mostra exercícios, tempo e grupos; a carga sugerida aparece na execução (números em cinza).
test('Hoje: o cartão mostra o treino do dia e Começar treino; a carga sugerida do domínio aparece na execução', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 // Semana anterior: supino 30 kg × 8 em todas as séries; a carga sugerida vem de placeholderFor + suggestNext.
 const sets = Array.from({ length: 4 }, () => ({ kg: '30', reps: '8', done: true }));
 await seed(page, backupFull({ '2026-11-04': { workouts: { UA: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 4, volume: 960 } }, log: { supino: sets } },
  // Issue #24: os outros treinos da rotina foram feitos depois, então o Upper A é o parado há mais tempo.
  ...Object.fromEntries([['2026-11-06', 'UB'], ['2026-11-10', 'LW']].map(([d, id]) => [d, { workouts: { [id!]: { sessionId: id, startedAt: 1, finishedAt: 2, status: 'done', sets: 4, volume: 960 } } }])) }));
 const card = page.getByRole('region', { name: 'Upper A' });
 await expect(card).toContainText('10 exercícios');
 const comecar = card.getByRole('link', { name: 'Começar treino' });
 await expect(comecar).toHaveAttribute('href', /#treino\/UA\/executar/);
 await comecar.click();
 // Semana leve: mantém a carga (30 kg), como sugestão em cinza na 1ª série do supino.
 await expect(page.getByLabel('Carga (kg), série 1')).toHaveAttribute('placeholder', '30');
});

// T2: "Amanhã", as observações da aula e o menu do dia saíram do Início (Funções sem lugar); o Treino livre fica na aba Treino.
test('Hoje: dia de aula mostra a aula e a semana; Fiz a aula registra e pede a sensação', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-12T12:00:00')); // quinta: aula na rotina de exemplo
 await seed(page, backupFull({}));
 await expect(page.getByRole('heading', { name: 'Jiu-jitsu', level: 2 })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Sua semana' })).toBeVisible();
 await page.getByRole('button', { name: 'Fiz a aula' }).click();
 await expect(page.getByText('Aula registrada.', { exact: true })).toBeVisible();
 await expect(page.getByRole('group', { name: 'Como terminou' })).toBeVisible();
 await expect(page.getByRole('button', { name: 'Mais opções do dia' })).toHaveCount(0);
 await expect(page.getByLabel(/Observações/)).toHaveCount(0);
});

test('Hoje: com hideDietNumbers, o cartão da dieta e as opções da refeição não mostram kcal', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await seed(page, backupFull({}, { onboarding: { v: 1, appliedOn: '2026-10-18', dietTargetsDisabled: false, hideDietNumbers: true, answers: { goal: 'saude', experience: 'nunca', daysPerWeek: 3, duration: 'medio', place: 'academia', activities: [] } } }));
 // T2: a linha da dieta virou o cartão de calorias (html/r2/01); com hideDietNumbers ele conta refeições.
 const line = page.locator('a.ini-calorias');
 await expect(line).toContainText('0 de 5 refeições');
 await expect(line).not.toContainText('kcal');
 await expect(page.getByRole('img', { name: /^Refeições: / })).toBeVisible();
 await line.click();
 await expect(page).toHaveURL(/#dieta$/);
 await page.goto('#dieta/cafe');
 // T4: as opções da refeição são o grupo "Escolha uma opção" (html/r3/02).
 const opcoes = page.getByRole('radiogroup', { name: 'Escolha uma opção' });
 await expect(opcoes).toBeVisible();
 await opcoes.getByRole('radio').first().click();
 await expect(opcoes).not.toContainText('kcal');
});

test('Treino livre: escolher da biblioteca, registrar, concluir; não marca o dia nem a sequência', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await seed(page, backupFull({}));
 await page.goto('#treino');
 await page.getByRole('link', { name: /Treino livre/ }).click();
 await expect(page.getByRole('heading', { name: 'Treino livre', level: 2 })).toBeVisible();
 await expect(page.getByRole('button', { name: 'Começar' })).toBeDisabled();
 await page.getByLabel('Buscar exercício').fill('supino');
 await page.getByRole('button', { name: /^Supino com halteres/ }).click();
 await expect(page.getByRole('button', { name: /^Supino com halteres/ })).toHaveAttribute('aria-pressed', 'true');
 await page.getByRole('link', { name: 'Começar com 1 exercício' }).click();
 await expect(page).toHaveURL(/#treino\/livre\/executar\?ex=supino/);
 await expect(page.getByText('Treino livre', { exact: true })).toBeVisible();
 await page.getByLabel('Repetições, série 1').fill('8');
 await page.getByLabel('Carga (kg), série 1').fill('20');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await saltarDescanso(page);
 await expect(page.getByRole('button', { name: 'Série 1 concluída' })).toHaveAttribute('aria-pressed', 'true');
 // Recarregar não perde a escolha (fica na URL) nem a série, depois de a gravação no IndexedDB concluir
 // (regressão do CI, run 44598078875: o reload caiu 3,4 ms depois do clique, antes da gravação assíncrona).
 await expect.poll(() => serieGravada(page), { message: 'série gravada no IndexedDB antes do reload' }).toBe(true);
 await page.reload();
 await expect(page.getByRole('button', { name: 'Série 1 concluída' })).toHaveAttribute('aria-pressed', 'true');
 await pedirConclusao(page);
 const dlg = page.getByRole('dialog', { name: 'Concluir o treino?' });
 if (await dlg.isVisible().catch(() => false)) await dlg.getByRole('button', { name: 'Concluir assim mesmo' }).click();
 await expect(page.getByRole('heading', { name: 'Treino concluído!' })).toBeVisible();
 await expect(page.getByText('Treino livre · salvo neste aparelho')).toBeVisible();
 const day = (await state(page)).history.days['2026-11-11'];
 expect(day.workouts.livre.status).toBe('done');
 expect(day.log.supino[0]).toMatchObject({ kg: '20', reps: '8', done: true });
 expect(day.acts?.gym).toBeUndefined();
 // Issue #24: com um treino feito hoje, o Início mostra o que foi feito e não pede outro.
 await page.goto('#inicio');
 await expect(page.getByRole('region', { name: 'Treino livre' }).getByText('Feito', { exact: true })).toBeVisible();
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveCount(0);
});

// Regressão do CI (run 44598078875): com a gravação lenta, a série só sobrevive ao reload depois de gravada, e o app a mantém depois disso.
test('Treino livre: série concluída sobrevive ao reload quando a gravação é lenta, desde que concluída', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await seed(page, backupFull({}));
 await slowWrites(page, 800);
 await page.goto('#treino/livre/executar?ex=supino'); await page.reload();
 await page.getByLabel('Repetições, série 1').fill('8');
 await page.getByLabel('Carga (kg), série 1').fill('20');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await saltarDescanso(page);
 await expect(page.getByRole('button', { name: 'Série 1 concluída' })).toHaveAttribute('aria-pressed', 'true');
 await expect.poll(() => serieGravada(page), { timeout: 8000 }).toBe(true);
 await page.reload();
 await expect(page.getByRole('button', { name: 'Série 1 concluída' })).toHaveAttribute('aria-pressed', 'true');
});

test('PWA: o manifesto tem os atalhos Treino de hoje, Registrar peso e Dieta, apontando para rotas que abrem', async ({ page, baseURL }) => {
 // Quinta sem academia: "Treino de hoje" cai no Início (o dia de academia está em pendencias-hoje.spec.ts).
 await page.clock.setFixedTime(new Date('2026-11-12T12:00:00'));
 await seed(page, backupFull({}));
 const manifest = await (await page.request.get(`${baseURL}manifest.webmanifest`)).json();
 const base = new URL(baseURL!).pathname;
 const names = manifest.shortcuts.map((s: any) => s.name);
 expect(names).toEqual(['Treino de hoje', 'Registrar peso', 'Dieta']);
 const h1: Record<string, string> = { 'Treino de hoje': 'Início', 'Registrar peso': 'Evolução', Dieta: 'Dieta' };
 // T2: o h1 do Início v2 é a saudação do desenho.
 const titulo = (nome: string) => nome === 'Início' ? page.locator('main h1.ini-h1') : page.getByRole('heading', { name: nome, level: 1 });
 for (const s of manifest.shortcuts) {
  expect(s.url.startsWith(base)).toBe(true);
  await page.goto(new URL(s.url, baseURL).toString());
  await expect(titulo(h1[s.name]!)).toBeAttached();
 }
});

test('Assistente: o voltar do celular recua um passo, sem guardar as respostas de saúde', async ({ page }) => {
 // T3: as 8 perguntas (html/r6, ADR 023); a saúde é a pergunta 6. Antes ela era o passo 1.
 await abrirPerguntas(page);
 const boasVindas = page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
 await responderAte6(page);
 await pa(page).getByRole('checkbox', { name: /^Nenhuma dessas/ }).click();
 await pa(page).getByRole('button', { name: 'Continuar', exact: true }).click();
 await pergunta(page, 7);
 await page.goBack();
 await pergunta(page, 6);
 // A resposta continua na memória da tela; nada foi para o histórico nem para o armazenamento.
 await expect(pa(page).getByRole('checkbox', { name: /^Nenhuma dessas/ })).toHaveAttribute('aria-checked', 'true');
 const leaked = await page.evaluate(() => JSON.stringify([history.state, { ...sessionStorage }, { ...localStorage }]));
 expect(leaked).not.toMatch(/"nenhum"|safety|seguran/i);
 for (let n = 5; n >= 1; n--) { await page.goBack(); await pergunta(page, n); }
 await page.goBack();
 await expect(boasVindas.getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await expect(page).toHaveURL(/\/Projeto-Treino\/|#inicio|\/$/);
});

/** Perguntas 1 a 5 com respostas simples, até a pergunta 6 (saúde). */
async function responderAte6(page: Page) {
 const c = () => pa(page).getByRole('button', { name: 'Continuar', exact: true }).click();
 await pa(page).getByRole('radio', { name: /^Perder gordura/ }).click(); await c();
 await pa(page).getByRole('radio', { name: /^Nunca treinei/ }).click(); await c();
 await pa(page).getByRole('button', { name: '3 dias', exact: true }).click();
 await pa(page).getByRole('button', { name: '45–60 min', exact: true }).click(); await c();
 await pa(page).getByRole('radio', { name: /^Academia/ }).click(); await c();
 await page.getByLabel('Idade').fill('30'); await page.getByLabel('Peso').fill('80'); await page.getByLabel('Altura').fill('1,75'); await c();
 await pergunta(page, 6);
}

test('Assistente offline: com o service worker pronto, o chunk do assistente vem do precache', async ({ page, context }) => {
 // T5.6: sem plano, o app abre nas Boas-vindas, que já vêm no chunk do assistente. O teste agora recarrega offline:
 // as Boas-vindas e as perguntas abrem a partir do precache.
 const boasVindas = page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
 await page.goto('#perfil');
 await page.waitForLoadState('networkidle');
 await expect(boasVindas).toBeVisible();
 await page.evaluate(async () => {
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise<void>(r => navigator.serviceWorker.addEventListener('controllerchange', () => r(), { once: true }));
 });
 await context.setOffline(true);
 await page.reload();
 await expect(boasVindas).toBeVisible();
 expect(await page.evaluate(() => performance.getEntriesByType('resource').some(e => /Assistente-/.test(e.name)))).toBe(true);
 await boasVindas.getByRole('button', { name: /^Montar meu plano/ }).click();
 // T3: as 8 perguntas do primeiro acesso v2 vêm no mesmo chunk do assistente.
 await pergunta(page, 1);
 await expect(pa(page).getByRole('heading', { level: 1 })).toBeVisible();
 await context.setOffline(false);
});
