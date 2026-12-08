// Conferência visual da T3 (PLANO.md, "Conferência objetiva"): as 8 perguntas e o Plano pronto, com as respostas do
// desenho, comparados com docs/redesenho/telas/r6/01 a 09 pelo pixelmatch (ADR 022). Falha acima de 8% em qualquer tela.
import { expect, test } from '@playwright/test';
import { DATA_T3, responderT3 } from '../fixtures/desenho/t3';
import { LIMITE, comparar, referencia } from './comparar';

const REFS: Record<string, string> = {
 Q1: 'r6/01-Q1Objetivo', Q2: 'r6/02-Q2Experiencia', Q3: 'r6/03-Q3Dias', Q4: 'r6/04-Q4Local', Q5: 'r6/05-Q5Corpo',
 Q6: 'r6/06-Q6Saude', Q7: 'r6/07-Q7Dores', Q8: 'r6/08-Q8Dieta', PlanoPronto: 'r6/09-PlanoPronto',
};
const NOMES: Record<string, string> = {
 Q1: 'Q1Objetivo', Q2: 'Q2Experiencia', Q3: 'Q3Dias', Q4: 'Q4Local', Q5: 'Q5Corpo', Q6: 'Q6Saude', Q7: 'Q7Dores', Q8: 'Q8Dieta', PlanoPronto: 'PlanoPronto',
};

test('T3 visual: as 9 telas do primeiro acesso', async ({ browser, baseURL }) => {
 test.setTimeout(180_000);
 const decod = await (await browser.newContext()).newPage();
 const resultados: Record<string, number> = {};
 const partes: Record<string, number> = {};
 const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'pt-BR' });
 const page = await context.newPage();
 await page.clock.install({ time: DATA_T3 });
 await page.goto('./');
 await page.getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page, async tela => {
  const ref = await referencia(decod, REFS[tela]);
  expect(ref.w).toBe(780);
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, 0); });
  partes[tela] = await comparar(decod, page, ref, NOMES[tela], resultados, 't3');
 });
 await context.close();
 await decod.context().close();
 for (const [tela, parte] of Object.entries(partes)) expect.soft(parte, `${tela}: ${(parte * 100).toFixed(1)}% de pixels diferentes (limite 8%)`).toBeLessThanOrEqual(LIMITE);
 expect(Object.keys(partes)).toHaveLength(9);
});
