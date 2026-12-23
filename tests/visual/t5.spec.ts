// Conferência visual da T5 (PLANO.md, "Conferência objetiva"): Evolução, Evolução do Frango, Recordes e o Perfil inteiro
// (390×1230) com os dados do desenho, comparados com docs/redesenho/telas/r4/01 a 04 pelo pixelmatch (ADR 022).
// Falha acima de 8% em qualquer tela.
import { expect, test } from '@playwright/test';
import { DATA_BACKUP_T5, DATA_T5, backupT5 } from '../fixtures/desenho/t5';
import { LIMITE, comparar, referencia } from './comparar';
import { abrirImportacao } from '../e2e/support/importacao';

const resultados: Record<string, number> = {};

const TELAS: { nome: string; ref: string; rota: string; titulo: string }[] = [
 { nome: 'Evolucao', ref: 'r4/01-Evolucao', rota: '#evolucao', titulo: 'Evolução' },
 { nome: 'EvolucaoFrango', ref: 'r4/02-EvolucaoFrango', rota: '#evolucao/frango', titulo: '5 semanas alcançadas' },
 { nome: 'Recordes', ref: 'r4/03-Recordes', rota: '#evolucao/recordes', titulo: 'Recordes' },
 { nome: 'Perfil', ref: 'r4/04-Perfil', rota: '#perfil', titulo: 'Perfil' },
];

for (const tela of TELAS) {
 test(`T5 visual: ${tela.nome}`, async ({ browser, baseURL }) => {
  const decod = await (await browser.newContext()).newPage();
  const ref = await referencia(decod, tela.ref);
  expect(ref.w).toBe(780);
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: ref.h / 2 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'pt-BR', permissions: ['notifications'] });
  const page = await context.newPage();
  await page.clock.install({ time: DATA_BACKUP_T5 });
  await page.goto('#perfil');
  await abrirImportacao(page);
  await page.locator('#backup-file').setInputFiles({ name: 't5-desenho.json', mimeType: 'application/json', buffer: Buffer.from(backupT5()) });
  await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  await expect(page.getByText(/Backup importado/)).toBeVisible();
  // Backup gerado em 15/12; a tela é vista em 18/12 ("Último: há 3 dias").
  await page.getByRole('button', { name: /^Fazer backup/ }).click();
  const baixou = page.waitForEvent('download');
  await page.getByRole('dialog', { name: 'Fazer backup' }).getByRole('button', { name: 'Baixar backup', exact: true }).click();
  await baixou;
  await expect(page.getByText(/Arquivo de backup gerado/).first()).toBeVisible();
  await page.clock.setSystemTime(DATA_T5);
  await page.goto(tela.rota);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: tela.titulo, exact: true })).toBeVisible();
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, 0); });
  const parte = await comparar(decod, page, ref, tela.nome, resultados, 't5');
  await context.close();
  await decod.context().close();
  expect(parte, `${tela.nome}: ${(parte * 100).toFixed(1)}% de pixels diferentes (limite 8%)`).toBeLessThanOrEqual(LIMITE);
 });
}
