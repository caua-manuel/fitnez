import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { abrirImportacao } from './support/importacao';

// Dados inteiramente sintéticos. O relógio do navegador é fixado em cada teste.
const START_SEMANA_4 = '2026-10-19'; // segunda-feira; 2026-11-11 (quarta) cai na semana 04, deload
const START_PRE = '2026-02-16'; // segunda-feira; 2026-02-12 (quinta) fica 4 dias antes do início
const backup = (start: string) => ({ v: 2, start });
const json = (f: string) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
// Backup completo (v3) com dias sintéticos, para dados de várias semanas.
const backupFull = (start: string, days: Record<string, any>, settings: Record<string, any> = {}) => {
 const plan = json('plan.json');
 return { v: 3, app: 'treino12', exportedAt: Date.now(), state: {
  v: 3, revision: 0,
  catalog: { plan: plan.plan, diet: json('diet.json'), recipes: json('recipes.json'), revision: 0 },
  settings: { start, sched: plan.sched, theme: 'auto', ...settings },
  history: { days, measurements: {} }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null },
 } };
};
const START_SEMANA_6 = '2026-10-05'; // segunda-feira; 2026-11-11 (quarta) cai na semana 6 (índice 5)
// Semanas de índice 2, 3 e 4: duas aulas de jiu-jitsu por semana e Upper A com carga estável ou subindo.
function tresSemanas(): Record<string, any> {
 const days: Record<string, any> = {};
 [[2, 40], [3, 35], [4, 42]].forEach(([w, kg]) => {
  const mon = addDays(START_SEMANA_6, w * 7);
  days[mon] = { acts: { bjj: true }, feel: 3 };
  days[addDays(mon, 3)] = { acts: { bjj: true }, feel: 3 };
  days[addDays(mon, 2)] = { acts: { gym: true }, workouts: { UA: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: kg * 8 } }, log: { supino: [{ kg: String(kg), reps: '8', done: true }] } };
 });
 return days;
}

async function state(page: Page): Promise<any> {
 return page.evaluate(async () => {
  const dbs = await indexedDB.databases();
  const name = dbs.find(d => d.name?.startsWith('treino12:'))!.name!;
  return new Promise((resolve, reject) => {
   const req = indexedDB.open(name);
   req.onerror = () => reject(req.error);
   req.onsuccess = () => {
    const db = req.result; const get = db.transaction(['state']).objectStore('state').get('active');
    get.onsuccess = () => { db.close(); resolve(get.result); }; get.onerror = () => reject(get.error);
   };
  });
 });
}
async function seed(page: Page, start: string, full?: object) {
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(full ?? backup(start))) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
 await page.goto('#inicio'); await page.reload();
 // T2: o h1 do Início v2 é a saudação ("Bora!"), "Dia de recarregar" ou "Plano concluído" (html/r2/01 e 02).
 await expect(page.locator('main h1.ini-h1')).toBeVisible();
}
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
// T2 (RELATORIO-T2, "Funções sem lugar"): o menu do dia (Trocar treino, Registrar outro dia), a contagem antes do plano,
// o checklist do condomínio, a linha da dieta, "Fazer outro treino" e o cartão da 3ª aula saíram do Início.
// Cada teste abaixo mantém a verificação onde o comportamento continua e confere a ausência do que saiu.
const semMenuAntigo = async (page: Page) => {
 await expect(page.getByRole('button', { name: 'Mais opções do dia' })).toHaveCount(0);
 await expect(page.getByRole('menuitem')).toHaveCount(0);
};

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 page.on('pageerror', e => errors.push(e.message));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem erros de console').toEqual([]); });

test('Início: dia de academia mostra semana, treino da rotina e Começar treino', async ({ page }, info) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./'); await seed(page, START_SEMANA_4);
 await expect(page.getByText('Quarta, 11 de novembro', { exact: true })).toBeVisible();
 // ADR 024: a semana conta atividades (5 marcas).
 await expect(page.getByRole('region', { name: 'Sua semana' })).toContainText(/\d de 5/);
 // Sem jargão no topo.
 await expect(page.getByText('RIR', { exact: false })).toHaveCount(0);
 await expect(page.getByRole('heading', { name: 'Upper A', level: 2 })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Upper A' })).toContainText('10 exercícios');
 const start = page.getByRole('link', { name: 'Começar treino' });
 await expect(start).toBeVisible();
 await expect(start).toHaveAttribute('href', /#treino\/UA\/executar/);
 // Sem atalhos que repetem a barra de abas nem segmentado Treino/Dieta.
 await expect(page.locator('.in-atalho')).toHaveCount(0);
 await expect(page.getByRole('group', { name: 'O que mostrar no cartão principal' })).toHaveCount(0);
 await semMenuAntigo(page);
 const body = await page.locator('main').innerText();
 expect(body).not.toContain('João'); expect(body).not.toContain('1.850');
 // A ação principal aparece sem rolar, acima da barra de abas flutuante.
 const barra = (await page.getByRole('navigation', { name: 'Navegação principal' }).boundingBox())!;
 expect((await start.boundingBox())!.y + 48).toBeLessThanOrEqual(barra.y);
 await expect(page.locator('.system-status')).toHaveCount(0);
 expect(await start.evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(97, 85, 245)'); // a cor da marca (--fz-brand #6155F5)
 expect(await noHScroll(page)).toBe(true);
 await page.screenshot({ path: info.outputPath('inicio-academia-360.png'), fullPage: true });
});

test('Início: dia de aula grava acts.bjj e feel', async ({ page }, info) => {
 await page.clock.setFixedTime(new Date('2026-11-12T12:00:00'));
 await page.goto('./'); await seed(page, START_SEMANA_4);
 await page.getByRole('button', { name: 'Fiz a aula' }).click();
 await page.getByRole('button', { name: 'Nota 4 de 5' }).click();
 await expect(page.getByRole('button', { name: 'Nota 4 de 5' })).toHaveAttribute('aria-pressed', 'true');
 await expect.poll(async () => (await state(page)).history.days['2026-11-12']?.feel).toBe(4);
 const day = (await state(page)).history.days['2026-11-12'];
 expect(day.acts.bjj).toBe(true);
 await page.reload();
 await expect(page.getByRole('button', { name: 'Nota 4 de 5' })).toHaveAttribute('aria-pressed', 'true');
 expect(await noHScroll(page)).toBe(true);
 await page.screenshot({ path: info.outputPath('inicio-bjj-360.png'), fullPage: true });
});

test('Início: a troca de treino gravada (over) continua valendo; o menu Trocar/Registrar outro dia saiu', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./');
 await seed(page, START_SEMANA_4, backupFull(START_SEMANA_4, { '2026-11-11': { over: 'LW' } }));
 await expect(page.getByRole('heading', { name: 'Lower', level: 2 })).toBeVisible();
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveAttribute('href', /#treino\/LW\/executar/);
 await semMenuAntigo(page);
 await expect(page.getByRole('dialog', { name: 'Registrar outro dia' })).toHaveCount(0);
});

test('Início: antes do plano mostra o primeiro treino e Começar treino grava a segunda-feira e abre o treino', async ({ page }, info) => {
 await page.clock.setFixedTime(new Date('2026-02-12T12:00:00'));
 await page.goto('./'); await seed(page, START_PRE);
 await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeAttached();
 // Quinta-feira é dia de jiu-jitsu na rotina: o cartão mostra o primeiro treino de academia do plano.
 const card = page.getByRole('region', { name: 'Lower' });
 await expect(card.getByText('Primeiro treino', { exact: true })).toBeVisible();
 await expect(card.getByRole('heading', { name: 'Lower', level: 2 })).toBeVisible();
 await expect(page.getByText('Seu plano começa em 4 dias')).toHaveCount(0); // contagem saiu (Funções sem lugar)
 expect(await noHScroll(page)).toBe(true);
 await page.screenshot({ path: info.outputPath('inicio-pre-360.png'), fullPage: true });
 // Abrir a folha não mexe na data de início. T5.1 f: o botão do dia de início diz "Começar treino" (era "Começar o
 // plano hoje"); confirmar grava a segunda-feira e abre o primeiro treino.
 await card.getByRole('button', { name: 'Começar treino' }).click();
 const dlg = page.getByRole('dialog', { name: 'Começar o plano nesta semana?' });
 await expect(dlg).toContainText('segunda-feira, 09/02');
 expect((await state(page)).settings.start).toBe(START_PRE);
 await dlg.getByRole('button', { name: 'Começar treino', exact: true }).click();
 await expect.poll(async () => (await state(page)).settings.start).toBe('2026-02-09');
 await expect(dlg).toHaveCount(0);
 await expect(page).toHaveURL(/#treino\/LW\/executar\?dia=2026-02-12$/);
 await page.goto('#inicio');
 // Semana 1, quinta: o cartão do dia passa a ser a aula.
 await expect(page.getByRole('button', { name: 'Fiz a aula' })).toBeVisible();
});

test('Perfil: mudar a data de início grava a segunda-feira, desfaz e vale após recarregar', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-02-12T12:00:00')); // quinta-feira
 await page.goto('./'); await seed(page, START_PRE);
 await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeAttached();
 await expect(page.getByRole('region', { name: 'Lower' }).getByRole('button', { name: 'Começar treino' })).toBeVisible(); // T5.1 f
 await page.goto('#perfil');
 await page.getByRole('button', { name: /Meu plano/ }).click();
 const dlg = page.getByRole('dialog', { name: 'Data de início do plano' });
 await expect(dlg).toBeVisible();
 await dlg.getByLabel('Data de início').fill('3000-01-01');
 await dlg.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(dlg.getByRole('alert')).toContainText('2020 e 2100');
 await dlg.getByLabel('Data de início').fill('2026-02-25'); // quarta -> segunda 23/02
 await expect(dlg).toContainText('(23/02)');
 await dlg.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByText("Plano começa em 23/02").first()).toBeVisible();
 await expect.poll(async () => (await state(page)).settings.start).toBe('2026-02-23');
 // T5: exato, porque a linha "Apagar todos os dados · Não dá para desfazer" do Perfil v2 também contém "desfazer".
 await page.getByRole('button', { name: 'Desfazer', exact: true }).click();
 await expect.poll(async () => (await state(page)).settings.start).toBe(START_PRE);
 await page.getByRole('button', { name: /Meu plano/ }).click();
 await page.getByRole('button', { name: 'Começar esta semana' }).click();
 await expect.poll(async () => (await state(page)).settings.start).toBe('2026-02-09');
 await page.goto('#inicio'); await page.reload();
 // Semana 1, quinta: dia de aula.
 await expect(page.getByRole('button', { name: 'Fiz a aula' })).toBeVisible();
});

// Issue #24: o domingo só é descanso quando os treinos da semana foram feitos (ter Lower, qua Upper A, sex Upper B).
const feito = (id: string) => ({ workouts: { [id]: { sessionId: id, startedAt: 1, finishedAt: 2, status: 'done', sets: 3, volume: 100 } } });
const SEMANA_EM_DIA = () => backupFull(START_SEMANA_4, { '2026-11-10': feito('LW'), '2026-11-11': feito('UA'), '2026-11-13': feito('UB') });

test('Início: descanso mostra o cartão de descanso e o próximo treino; o checklist do condomínio saiu', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-15T12:00:00')); // domingo
 await page.goto('./'); await seed(page, START_SEMANA_4, SEMANA_EM_DIA());
 await expect(page.getByRole('heading', { name: 'Dia de recarregar', level: 1 })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Sua semana' })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Hoje é dia de descanso' })).toBeVisible();
 // Próximo treino: terça, Lower (segunda é aula).
 const prox = page.locator('a.ini-proximo');
 await expect(prox).toContainText('Terça');
 await expect(prox).toContainText('Lower');
 await expect(prox).toHaveAttribute('href', /#treino\/LW$/);
 await expect(page.getByText('Opcional: treino do condomínio')).toHaveCount(0);
 await expect(page.getByRole('button', { name: /^Mobilidade: 90\/90/ })).toHaveCount(0);
});

test('Início: Treinar hoje abre uma folha acessível e devolve o foco', async ({ page }) => {
 // Substitui "Trocar treino" (saiu): a folha do dia de descanso tem o mesmo comportamento de acessibilidade.
 await page.clock.setFixedTime(new Date('2026-11-15T12:00:00')); // domingo
 await page.goto('./'); await seed(page, START_SEMANA_4, SEMANA_EM_DIA());
 const trigger = page.getByRole('button', { name: 'Treinar hoje' });
 await trigger.click();
 const dlg = page.getByRole('dialog', { name: 'Treinar hoje' });
 await expect(dlg).toBeVisible();
 await expect.poll(async () => { const b = (await dlg.boundingBox())!; return b.y >= 0 && b.y + b.height <= 801; }).toBe(true); // espera a animação de subida
 const box = (await dlg.boundingBox())!;
 // por cima da barra de abas: o ponto sobre a folha é da folha
 expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[role=dialog]'), [box.x + 20, 800 - 20])).toBe(true);
 await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
 // Escape fecha e devolve o foco
 await page.keyboard.press('Escape');
 await expect(dlg).toHaveCount(0);
 await expect(trigger).toBeFocused();
 await trigger.click();
 await expect(dlg.getByRole('link', { name: /^Upper B\b/ })).toHaveAttribute('href', /#treino\/UB\/executar/);
 await semMenuAntigo(page);
});

test('Início: Registrar outro dia saiu do Início; o dia de hoje segue como padrão', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./'); await seed(page, START_SEMANA_4);
 await semMenuAntigo(page);
 await expect(page.getByText('Registrando:', { exact: false })).toHaveCount(0);
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveAttribute('href', /#treino\/UA\/executar/);
});

test('Início: treino previsto concluído mostra Feito e Ver resultado; lista os demais treinos do dia', async ({ page }, info) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./');
 const days = { '2026-11-11': { acts: { gym: true }, workouts: {
  UA: { sessionId: 'UA', startedAt: 1, finishedAt: 5, status: 'done', sets: 3, volume: 900 },
  UB: { sessionId: 'UB', startedAt: 10, status: 'partial', sets: 1, volume: 100 } } } };
 await seed(page, START_SEMANA_6, backupFull(START_SEMANA_6, days));
 const ua = page.getByRole('region', { name: 'Upper A' });
 await expect(ua.getByText('Feito', { exact: true })).toBeVisible();
 await expect(ua.getByRole('heading', { name: 'Upper A', level: 2 })).toBeVisible();
 await expect(ua.getByRole('link', { name: 'Ver resultado' })).toHaveAttribute('href', /#treino\/UA\/concluido/);
 await expect(ua.getByRole('link', { name: 'Começar treino' })).toHaveCount(0);
 const ub = page.getByRole('region', { name: 'Upper B' });
 await expect(ub.getByRole('link', { name: 'Continuar treino' })).toHaveAttribute('href', /#treino\/UB\/executar/);
 await page.screenshot({ path: info.outputPath('inicio-varios-360.png'), fullPage: true });
 await expect(page.getByRole('button', { name: 'Fazer outro treino' })).toHaveCount(0); // saiu (Funções sem lugar)
});

test('Início: treino concluído gravado só no campo legado também aparece como Feito', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./');
 const days = { '2026-11-11': { acts: { gym: true }, workout: { sessionId: 'UA', startedAt: 1, finishedAt: 5, status: 'done', sets: 3, volume: 900 } } };
 await seed(page, START_SEMANA_6, backupFull(START_SEMANA_6, days));
 await expect(page.getByRole('region', { name: 'Upper A' }).getByText('Feito', { exact: true })).toBeVisible();
 await expect(page.getByRole('link', { name: 'Ver resultado' })).toBeVisible();
});

test('Início: Desmarcar aula oferece Desfazer e devolve a aula e a nota', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-12T12:00:00')); // quinta-feira, dia de aula na semana 4
 await page.goto('./'); await seed(page, START_SEMANA_4);
 await page.getByRole('button', { name: 'Fiz a aula' }).click();
 await page.getByRole('button', { name: 'Nota 4 de 5' }).click();
 await expect.poll(async () => (await state(page)).history.days['2026-11-12']?.feel).toBe(4);
 await page.getByRole('button', { name: 'Desmarcar aula' }).click();
 await expect(page.getByRole('button', { name: 'Fiz a aula' })).toBeVisible();
 await page.locator('.ui-toast').getByRole('button', { name: 'Desfazer' }).click();
 await expect(page.getByRole('button', { name: 'Nota 4 de 5' })).toHaveAttribute('aria-pressed', 'true');
 await expect.poll(async () => { const d = (await state(page)).history.days['2026-11-12']; return [d?.acts?.bjj, d?.feel]; }).toEqual([true, 4]);
});

test('Início: o cartão de calorias mostra o consumido, a meta e as refeições que faltam', async ({ page }) => {
 // Substitui a linha da dieta (próxima refeição e kcal restantes) pelo cartão de calorias do desenho (html/r2/01).
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./'); await seed(page, START_SEMANA_4);
 const cal = page.locator('a.ini-calorias');
 await expect(cal).toContainText('Calorias de hoje');
 await expect(cal).toContainText(/0 de \d/);
 await expect(cal).toContainText(/Falta/);
 await expect(cal).toHaveAttribute('href', /#dieta$/);
 await expect(page.locator('a.in-dieta')).toHaveCount(0);
 await expect(page.getByRole('link', { name: 'Começar treino' })).toBeVisible();
});

test('Início: a 3ª aula não aparece no Início antes da semana 6', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./'); await seed(page, START_SEMANA_4);
 await expect(page.getByRole('heading', { name: '3ª aula de jiu-jitsu' })).toHaveCount(0);
});

test('Início: com 3 semanas de dados a 3ª aula também não aparece; o sono declarado continua guardado', async ({ page }, info) => {
 // O cartão da 3ª aula saiu do Início (Funções sem lugar). Os critérios seguem cobertos em tests/unit (jiujitsu).
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./');
 await seed(page, START_SEMANA_6, backupFull(START_SEMANA_6, tresSemanas(), { sleepOk: { '2': true } }));
 await expect(page.getByRole('region', { name: '3ª aula de jiu-jitsu' })).toHaveCount(0);
 await expect(page.getByRole('switch', { name: 'Dormi 7 h ou mais nesta semana' })).toHaveCount(0);
 await page.screenshot({ path: info.outputPath('inicio-3a-aula-360.png'), fullPage: true });
 expect((await state(page)).settings.sleepOk).toEqual({ '2': true });
});

test('Início: 3ª aula elegível não aparece no Início e os dados não mudam', async ({ page }) => {
 await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
 await page.goto('./');
 await seed(page, START_SEMANA_6, backupFull(START_SEMANA_6, tresSemanas(), { sleepOk: { '2': true, '3': true, '4': true } }));
 await expect(page.getByText('Você pode considerar uma 3ª aula', { exact: false })).toHaveCount(0);
 expect((await state(page)).settings.sleepOk).toEqual({ '2': true, '3': true, '4': true });
});

test.describe('320 x 640', () => {
 test.use({ viewport: { width: 320, height: 640 } });
 test('Início: botões sem rolagem horizontal nem corte', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date('2026-11-11T12:00:00'));
  await page.goto('./');
  await seed(page, START_SEMANA_6, backupFull(START_SEMANA_6, tresSemanas()));
  expect(await noHScroll(page)).toBe(true);
  const botoes = await page.locator('.ini-hoje .ini-botao').all();
  expect(botoes.length).toBeGreaterThan(0);
  for (const b of botoes) {
   expect(await b.evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
   expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({ path: info.outputPath('inicio-320.png'), fullPage: true });
 });
});
