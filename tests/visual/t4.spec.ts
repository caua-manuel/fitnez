// Conferência visual da T4 (PLANO.md, "Conferência objetiva"): as 5 telas da Dieta com os dados do desenho, comparadas
// com docs/redesenho/telas/r3/01 a 05 pelo pixelmatch (ADR 022). Falha acima de 8% em qualquer tela.
import { expect, test, type Page } from '@playwright/test';
import { DATA_DIETA, DATA_FIM_DO_DIA, backupT4 } from '../fixtures/desenho/t4';
import { LIMITE, comparar, referencia } from './comparar';
import { abrirImportacao } from '../e2e/support/importacao';

const resultados: Record<string, number> = {};

const TELAS: { nome: string; ref: string; quando: Date; backup: string; rota: string; titulo: string; preparar?: (p: Page) => Promise<void> }[] = [
 { nome: 'DietaDia', ref: 'r3/01-DietaDia', quando: DATA_DIETA, backup: backupT4(), rota: '#dieta', titulo: 'Dieta' },
 { nome: 'Refeicao', ref: 'r3/02-Refeicao', quando: DATA_DIETA, backup: backupT4(), rota: '#dieta/lanche', titulo: 'Lanche',
  preparar: async p => { await p.getByRole('radio', { name: /Iogurte com aveia/ }).click(); await expect(p.getByRole('radio', { name: /Iogurte com aveia/ })).toHaveAttribute('aria-checked', 'true'); } },
 { nome: 'GerenciarOpcoes', ref: 'r3/03-GerenciarOpcoes', quando: DATA_DIETA, backup: backupT4({ editada: true }), rota: '#dieta/lanche/gerenciar?opcao=A', titulo: 'Editar opção' },
 { nome: 'Metas', ref: 'r3/04-Metas', quando: DATA_DIETA, backup: backupT4(), rota: '#dieta/metas', titulo: 'Metas de dieta' },
 { nome: 'FimDoDia', ref: 'r3/05-FimDoDia', quando: DATA_FIM_DO_DIA, backup: backupT4({ copos: 4 }), rota: '#dieta/fim-do-dia', titulo: 'O que você comeu hoje?' },
];



for (const tela of TELAS) {
 test(`T4 visual: ${tela.nome}`, async ({ browser, baseURL }) => {
  const decod = await (await browser.newContext()).newPage();
  const ref = await referencia(decod, tela.ref);
  expect(ref.w).toBe(780);
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: ref.h / 2 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'pt-BR' });
  const page = await context.newPage();
  await page.clock.install({ time: tela.quando });
  await page.goto('#perfil');
  await abrirImportacao(page);
  await page.locator('#backup-file').setInputFiles({ name: 't4-desenho.json', mimeType: 'application/json', buffer: Buffer.from(tela.backup) });
  await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  await expect(page.getByText(/Backup importado/)).toBeVisible();
  await page.goto(tela.rota);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: tela.titulo, exact: true })).toBeVisible();
  if (tela.preparar) await tela.preparar(page);
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, 0); });
  const parte = await comparar(decod, page, ref, tela.nome, resultados, 't4');
  await context.close();
  await decod.context().close();
  expect(parte, `${tela.nome}: ${(parte * 100).toFixed(1)}% de pixels diferentes (limite 8%)`).toBeLessThanOrEqual(LIMITE);
 });
}
