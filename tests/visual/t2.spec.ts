// Conferência visual da T2 (PLANO.md, "Conferência objetiva"): Início (dia de treino e de descanso) e Boas-vindas, com os
// dados do desenho, comparados com docs/redesenho/telas/r2/01 a 03 pelo pixelmatch (ADR 022). Falha acima de 8%.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { DATA_QUINTA, DATA_SABADO, backupT2 } from '../fixtures/desenho/t2';
import { LIMITE, comparar, referencia } from './comparar';
import { abrirImportacao } from '../e2e/support/importacao';

const resultados: Record<string, number> = {};

/** "Atualização disponível": um service worker de mentira com uma versão esperando (o desenho mostra a faixa). */
async function simularAtualizacao(page: Page) {
 await page.addInitScript(() => {
  const waiting = { postMessage: () => undefined };
  Object.defineProperty(navigator.serviceWorker, 'register', { value: () => Promise.resolve({ waiting, active: { postMessage: () => undefined }, installing: null, addEventListener: () => undefined }) });
 });
}

async function abrir(browser: Browser, baseURL: string, h: number, quando: Date, backup: string | null, atualizar: boolean) {
 const context = await browser.newContext({ baseURL, viewport: { width: 390, height: h }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'pt-BR' });
 const page = await context.newPage();
 if (atualizar) await simularAtualizacao(page);
 await page.clock.install({ time: quando });
 if (backup) {
  await page.goto('#perfil');
  await abrirImportacao(page);
  await page.locator('#backup-file').setInputFiles({ name: 't2-desenho.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
  await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  await expect(page.getByText(/Backup importado/)).toBeVisible();
 }
 return { context, page };
}

const TELAS = [
 { nome: 'Inicio', ref: 'r2/01-Inicio', quando: DATA_QUINTA, backup: backupT2('quinta'), atualizar: true, titulo: 'Bora, Cauã' },
 { nome: 'InicioDescanso', ref: 'r2/02-InicioDescanso', quando: DATA_SABADO, backup: backupT2('sabado'), atualizar: false, titulo: 'Dia de recarregar' },
 { nome: 'BoasVindas', ref: 'r2/03-BoasVindas', quando: DATA_QUINTA, backup: null, atualizar: false, titulo: 'Oi! Eu sou o Frango.' },
] as const;

test.describe.configure({ mode: 'serial' });

for (const tela of TELAS) {
 test(`T2 visual: ${tela.nome}`, async ({ browser, baseURL }) => {
  const decod = await (await browser.newContext()).newPage();
  const ref = await referencia(decod, tela.ref);
  expect(ref.w).toBe(780);
  const { context, page } = await abrir(browser, baseURL!, ref.h / 2, tela.quando, tela.backup, tela.atualizar);
  await page.goto(tela.backup ? '#inicio' : './');
  if (tela.backup) await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: tela.titulo, exact: true })).toBeVisible();
  if (tela.atualizar) await expect(page.getByRole('button', { name: 'Atualizar', exact: true })).toBeVisible();
  const parte = await comparar(decod, page, ref, tela.nome, resultados, 't2');
  await context.close();
  await decod.context().close();
  expect(parte, `${tela.nome}: ${(parte * 100).toFixed(1)}% de pixels diferentes (limite 8%)`).toBeLessThanOrEqual(LIMITE);
 });
}
