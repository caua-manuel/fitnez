// Com o preview aberto: node scripts/capturas-redesenho-r1.cjs
// FITNEZ_CAPTURAS_URL permite apontar para outro preview. Use FITNEZ_CAPTURAS_ETAPA=r1.1 para as cinco telas da revisão.
const { chromium } = require('@playwright/test');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const assert = require('node:assert/strict');

const url = process.env.FITNEZ_CAPTURAS_URL ?? 'http://localhost:4173/Projeto-Treino/';
const stage = process.env.FITNEZ_CAPTURAS_ETAPA ?? 'final';
const raw = `.frontend-checks/r1-capturas/${stage}`;
const revision = stage === 'r1.1';
const output = revision ? 'docs/handoffs/capturas-redesenho/r1.1' : 'docs/handoffs/capturas-redesenho/r1';
const day = '2026-12-04';
const clockStart = new Date(`${day}T12:00:00`).getTime();
const id = 'R1';
const exercises = ['agach', 'leg', 'bulg', 'stiff', 'pant_pe', 'mesa'];
const names = ['Agachamento com barra', 'Leg press', 'Agachamento búlgaro', 'Stiff com barra', 'Panturrilha em pé', 'Mesa flexora'];
const row = (kg, reps, done) => ({ kg: String(kg), reps: String(reps), done });

async function fixture() {
 const json = async (file) => JSON.parse(await readFile(`data/${file}`, 'utf8'));
 const [{ plan, sched }, diet, recipes] = await Promise.all([json('plan.json'), json('diet.json'), json('recipes.json')]);
 plan.sess[id] = { name: 'Pernas A', ex: exercises };
 exercises.forEach((ex, i) => {
  const count = i === 1 || i === 4 ? 3 : 4;
  Object.assign(plan.ex[ex], { n: names[i], s: [count, count, count], rest: 90 });
 });
 plan.ex.bulg.r = ['8–10 por perna', '8–10 por perna', '8–10 por perna'];
 const workout = { sessionId: id, startedAt: clockStart - 23 * 60_000 - 10_000, status: 'partial', sets: 9, volume: 0, later: ['mesa'] };
 const log = {
  agach: Array.from({ length: 4 }, () => row(60, 8, true)),
  leg: Array.from({ length: 3 }, () => row(140, 8, true)),
  bulg: [row(20, 10, true), row(20, 10, true), row('22,5', 8, false), row('', '', false)],
 };
 return { v: 3, app: 'treino12', exportedAt: clockStart, state: {
  v: 3, revision: 0, catalog: { revision: 0, plan, diet, recipes },
  settings: { start: '2026-11-30', startConfirmed: true, sched, theme: 'auto', profile: { name: 'Cauã' } },
  history: { measurements: {}, days: {
   '2026-11-27': { log: { leg: [row(130, 8, true)], bulg: [row(20, 10, true)] } },
   [day]: { workout, workouts: { [id]: workout }, log, over: id },
  } },
  recovery: {}, snapshots: {}, meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null, prompts: { persistAskedAt: 1, installShownAt: 1 } },
 } };
}

async function prepare(context, backup) {
 const page = await context.newPage();
 await page.clock.install({ time: new Date(clockStart) });
 await page.goto(url + '#perfil');
 await page.locator('#backup-cabeca').click();
 await page.locator('#backup-file').setInputFiles({ name: 'r1-sintetico.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await page.getByText(/Backup importado/).waitFor();
 await page.goto(url + `#treino/${id}/executar?dia=${day}`);
 await page.getByRole('heading', { name: names[2], exact: true }).waitFor();
 await page.clock.pauseAt(new Date(clockStart + 60_000));
 return page;
}

async function pair(browser, bytes, name, theme) {
 const ref = await readFile(`docs/redesenho/telas/r1/${name}.webp`);
 const context = await browser.newContext({ viewport: { width: 1560, height: 1688 } });
 try {
  const page = await context.newPage();
  await page.setContent(`<body style="margin:0;display:flex"><img width="780" height="1688" src="data:image/webp;base64,${ref.toString('base64')}"><img width="780" height="1688" src="data:image/png;base64,${bytes.toString('base64')}"></body>`);
  await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
  await page.screenshot({ path: `${output}/${theme}-${name}.png` });
 } finally { await context.close(); }
}

async function shot(browser, page, name, theme) {
 await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].filter(img => img.complete || img.getBoundingClientRect().top < innerHeight).map(img => img.decode().catch(() => undefined)));
  window.scrollTo(0, 0);
 });
 assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${name}: rolagem horizontal`);
 const bytes = await page.screenshot({ animations: 'disabled' });
 await writeFile(`${raw}/${theme}-${name}.png`, bytes);
 if (stage === 'final' || revision) await pair(browser, bytes, name, theme);
 console.log(theme, name);
}

async function run() {
 await mkdir(raw, { recursive: true });
 if (stage === 'final' || revision) await mkdir(output, { recursive: true });
 const backup = await fixture();
 const browser = await chromium.launch();
 try {
  for (const theme of ['light', 'dark']) {
   const options = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'pt-BR', colorScheme: theme, reducedMotion: 'reduce' };
   const context = await browser.newContext(options);
   await context.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: async () => {} });
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
   });
   const page = await prepare(context, backup);
   await page.getByLabel('Carga (kg), série 3', { exact: true }).focus();
   await shot(browser, page, '01-Main', theme);
   await page.getByRole('button', { name: 'Série 3 concluída', exact: true }).click();
   await page.getByRole('timer').waitFor();
   await page.clock.runFor(6000);
   if (!revision) await shot(browser, page, '02-Descanso', theme);
   await page.getByRole('button', { name: 'Ver lista do treino' }).click();
   await page.getByRole('dialog', { name: 'Pernas A' }).waitFor();
   await shot(browser, page, '03-ListaTreino', theme);
   await page.keyboard.press('Escape');
   assert.equal(await page.getByRole('button', { name: 'Ver lista do treino' }).evaluate(e => document.activeElement === e), true);
   await page.getByRole('button', { name: 'Ver lista do treino' }).click();
   await page.getByRole('button', { name: 'Concluir treino', exact: true }).click();
   await page.getByRole('dialog', { name: 'Concluir o treino?' }).waitFor();
   await shot(browser, page, '04-ConcluirTreino', theme);
   await page.clock.resume();
   await page.getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
   await page.getByRole('heading', { name: 'Treino concluído!' }).waitFor();
   await page.getByRole('button', { name: 'Na medida' }).click();
   await page.getByRole('button', { name: 'Na medida', pressed: true }).waitFor();
   await shot(browser, page, '05-Concluido', theme);
   await context.close();

   const other = await browser.newContext(options);
   const minimize = await prepare(other, backup);
   await minimize.getByRole('button', { name: 'Série 3 concluída', exact: true }).click();
   await minimize.getByRole('timer').waitFor();
   await minimize.clock.runFor(10_000);
   await minimize.getByRole('link', { name: 'Minimizar treino e voltar ao Início' }).click();
   await minimize.getByRole('link', { name: /Voltar ao treino em andamento/ }).waitFor();
   await shot(browser, minimize, '06-BarraAndamento', theme);
   await other.close();
  }
 } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
