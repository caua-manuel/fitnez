// Modo academia em lista (issue #27, ADR 025): 1 toque por exercício. Dados sintéticos com carga conhecida em todos os exercícios.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { backupFile, importBackup, readDb } from './support/adr011';

const plano = JSON.parse(readFileSync(new URL('../../data/plan.json', import.meta.url), 'utf8')).plan;
const TREINO = 'LW', DIA = '2026-12-22', ANTES = '2026-12-15';
test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR', storageState: { cookies: [], origins: [] } });

/** Uma semana antes, o treino inteiro feito: todos os exercícios têm carga e repetições sugeridas. */
function historico() {
 const log = Object.fromEntries(plano.sess[TREINO].ex.map((e: string) => { const m = plano.ex[e].m;
  return [e, Array.from({ length: plano.ex[e].s[0] }, () => ({ kg: m === 'kg' || m === 'kgs' ? '20' : '', reps: '8', done: true }))]; }));
 return { [ANTES]: { workouts: { [TREINO]: { sessionId: TREINO, startedAt: 1, finishedAt: 2, status: 'done', sets: 20, volume: 1000 } }, log },
  // Os outros treinos foram feitos depois: o "E hoje?" sugere este.
  ...Object.fromEntries([['2026-12-16', 'UA'], ['2026-12-18', 'UB']].map(([d, id]) => [d, { workouts: { [id!]: { sessionId: id, startedAt: 1, finishedAt: 2, status: 'done', sets: 3, volume: 1 } } }])) };
}
async function preparar(page: Page, days: Record<string, unknown> = historico()) {
 await page.clock.install({ time: new Date(`${DIA}T12:00:00`) });
 const f = backupFile(days); f.state.settings.start = '2026-12-14';
 await importBackup(page, f);
}
const abrir = async (page: Page) => { await page.goto(`#treino/${TREINO}/executar?dia=${DIA}`); await expect(page.getByRole('list', { name: 'Exercícios do treino' })).toBeVisible(); };
const oks = (page: Page) => page.getByRole('button', { name: /: feito$/ });
const hoje = async (page: Page) => (await readDb(page)).history.days[DIA];

test('9 exercícios com carga conhecida: 11 toques, do Início ao resultado', async ({ page }) => {
 await preparar(page);
 await page.goto('#inicio');
 let toques = 0; const tocar = async (l: ReturnType<Page['locator']>) => { await l.click(); toques++; };
 await tocar(page.getByRole('link', { name: 'Começar treino' }));
 await expect(oks(page)).toHaveCount(9);
 for (let i = 0; i < 9; i++) { await tocar(oks(page).nth(i)); await expect(oks(page).nth(i)).toHaveAttribute('aria-pressed', 'true'); }
 // O último ✓ não encerra o treino.
 await expect(page).toHaveURL(/executar/);
 await tocar(page.getByRole('button', { name: 'Terminar' }));
 await expect(page.getByText('Treino concluído!')).toBeVisible();
 expect(toques).toBe(11);
 const d = await hoje(page);
 expect(d.workouts[TREINO]).toMatchObject({ status: 'done', skipped: [] });
 for (const e of plano.sess[TREINO].ex) expect(d.log[e].every((s: { done: boolean; kind?: string }) => s.done && s.kind !== 'warm'), e).toBe(true);
});

test('grava igual ao série por série', async ({ page, browser, baseURL }) => {
 const series = async (lista: boolean) => {
  const c = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'pt-BR', storageState: { cookies: [], origins: [] } }); const p = await c.newPage();
  await preparar(p);
  if (!lista) await p.evaluate(() => localStorage.setItem('treino12:modo-treino', 'serie'));
  await p.goto(`#treino/${TREINO}/executar?dia=${DIA}`);
  const primeiro = plano.sess[TREINO].ex[0];
  if (lista) await oks(p).first().click();
  else for (let i = 0; i < plano.ex[primeiro].s[0]; i++) { await p.getByRole('button', { name: /^Concluir série/ }).click(); await p.getByRole('button', { name: 'Pular descanso' }).click(); }
  await expect.poll(async () => (await hoje(p))?.workouts?.[TREINO]?.sets).toBe(plano.ex[primeiro].s[0]);
  const d = await hoje(p); await c.close();
  return { log: d.log[primeiro], sets: d.workouts[TREINO].sets, volume: d.workouts[TREINO].volume, status: d.workouts[TREINO].status };
 };
 expect(await series(true)).toEqual(await series(false));
});

test('tocar de novo desfaz; fechar no meio, sem internet, mantém o que foi marcado', async ({ page, context }) => {
 await preparar(page); await abrir(page);
 await page.evaluate(() => navigator.serviceWorker.ready);
 await expect(page.getByText('Disponível offline')).toBeAttached();
 await oks(page).nth(0).click(); await oks(page).nth(1).click(); await oks(page).nth(1).click();
 await expect(oks(page).nth(1)).toHaveAttribute('aria-pressed', 'false');
 await expect.poll(async () => (await hoje(page)).workouts[TREINO].sets).toBe(plano.ex[plano.sess[TREINO].ex[0]].s[0]);
 await context.setOffline(true);
 await page.reload();
 await expect(oks(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
 await oks(page).nth(2).click();
 await page.getByRole('link', { name: 'Minimizar treino e voltar ao Início' }).click();
 await page.getByRole('link', { name: 'Continuar treino' }).click();
 await expect(oks(page).nth(2)).toHaveAttribute('aria-pressed', 'true');
});

test('sem histórico, o ✓ pede o que foi feito em vez de inventar', async ({ page }) => {
 await preparar(page, {}); await abrir(page);
 await oks(page).nth(1).click();
 const folha = page.getByRole('dialog', { name: plano.ex[plano.sess[TREINO].ex[1]].n });
 await folha.getByRole('button', { name: 'Feito' }).click();
 await expect(folha.getByRole('alert')).toHaveText('Digite a carga.');
 await folha.getByLabel('Carga (kg)').fill('40'); await folha.getByLabel('Repetições por série').fill('6');
 await folha.getByRole('button', { name: 'Feito' }).click();
 await expect(oks(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
 expect((await hoje(page)).log[plano.sess[TREINO].ex[1]][0]).toMatchObject({ kg: '40', reps: '6', done: true });
});

test('descanso só quando pedido, numa faixa que não cobre a lista; série por série fica no menu e é lembrado', async ({ page }) => {
 await preparar(page); await abrir(page);
 await oks(page).nth(0).click();
 await expect(page.getByRole('timer')).toHaveCount(0);
 await page.getByRole('button', { name: 'Descanso', exact: true }).click();
 await expect(page.getByRole('timer')).toBeVisible();
 await oks(page).nth(1).click(); // a lista continua usável
 await expect(oks(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
 await page.getByRole('button', { name: 'Mais opções do treino' }).click();
 await page.getByRole('button', { name: 'Registrar série por série' }).click();
 await expect(page.getByRole('button', { name: 'Ver lista do treino' })).toBeVisible();
 await page.reload();
 await expect(page.getByRole('button', { name: 'Ver lista do treino' })).toBeVisible();
});

test('alvos: ✓ de 64 px, o resto com 48 px ou mais; o fim da lista não fica atrás do rodapé', async ({ page }) => {
 await preparar(page); await abrir(page);
 const ok = (await oks(page).first().boundingBox())!;
 expect([Math.round(ok.width), Math.round(ok.height)]).toEqual([64, 64]);
 for (const b of await page.locator('.ml button, .ml a').all()) { const c = (await b.boundingBox())!; expect(Math.round(Math.min(c.width, c.height))).toBeGreaterThanOrEqual(48); }
 await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
 const fim = (await page.locator('.ml-lista li').last().boundingBox())!, rodape = (await page.locator('.ml-rodape').boundingBox())!;
 expect(fim.y + fim.height).toBeLessThanOrEqual(rodape.y);
});

test('terminar com exercício faltando pede confirmação e registra o resto como pulado', async ({ page }) => {
 await preparar(page); await abrir(page);
 await expect(page.getByRole('button', { name: 'Terminar' })).toBeDisabled();
 await oks(page).nth(0).click();
 await page.getByRole('button', { name: 'Terminar' }).click();
 await page.getByRole('dialog', { name: 'Concluir o treino?' }).getByRole('button', { name: 'Concluir assim mesmo' }).click();
 await expect(page.getByText('Treino concluído!')).toBeVisible();
 expect((await hoje(page)).workouts[TREINO].skipped).toHaveLength(8);
});

// ---------- #28 ----------
const SEGUNDO = plano.sess[TREINO].ex[1] as string; // agachamento: faixa do plano, pernas (passo de 5 kg)

test('#28: "Fiz mais" custa 1 toque, soma 1 em cada série e some no topo da faixa', async ({ page }) => {
 const h = historico() as Record<string, any>, topo = Number(/(\d+)\s*$/.exec(plano.ex[SEGUNDO].r[0])![1]);
 h[ANTES].log[SEGUNDO] = h[ANTES].log[SEGUNDO].map((s: object) => ({ ...s, reps: String(topo - 1) }));
 await preparar(page, h); await abrir(page);
 await oks(page).nth(1).click();
 const mais = page.getByRole('button', { name: `Fiz mais: +1 repetição por série em ${plano.ex[SEGUNDO].n}` });
 await mais.click();
 await expect(mais).toHaveCount(0);
 await expect.poll(async () => (await hoje(page)).log[SEGUNDO].map((s: { reps: string }) => s.reps)).toEqual(h[ANTES].log[SEGUNDO].map(() => String(topo)));
});

test('#28: corrigir a carga em um passo custa 3 toques, sem teclado; vírgula mantida', async ({ page }) => {
 await preparar(page); await abrir(page);
 await page.getByRole('button', { name: `Ajustar ${plano.ex[SEGUNDO].n}` }).click();
 const folha = page.getByRole('dialog', { name: plano.ex[SEGUNDO].n });
 // Abrir não põe o cursor num campo: no iPhone, isso abriria o teclado.
 await page.waitForTimeout(400);
 expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('INPUT');
 await folha.getByRole('button', { name: 'Mais carga' }).click();
 await expect(folha.getByLabel('Carga (kg)')).toHaveValue('30'); // o histórico passou do topo da faixa: a sugestão já era 25, e o passo de pernas é 5
 await folha.getByRole('button', { name: 'Feito' }).click();
 await expect.poll(async () => (await hoje(page)).log[SEGUNDO][0].kg).toBe('30');
 await page.getByRole('button', { name: `Ajustar ${plano.ex[SEGUNDO].n}` }).click();
 await folha.getByLabel('Carga (kg)').fill('22.5');
 await folha.getByRole('button', { name: 'Feito' }).click();
 await expect.poll(async () => (await hoje(page)).log[SEGUNDO][0].kg).toBe('22,5');
});
