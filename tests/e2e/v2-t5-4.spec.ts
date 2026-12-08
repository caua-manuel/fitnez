// T5.4 (ajuste final): exercício sem RIR no JSON da divisão (Pallof press, Prancha) não recebe o RIR automático da
// semana. Mostra só séries × repetições (ou tempo) e a dica de execução; os outros exercícios seguem com o RIR deles.
// A regra pura está em tests/unit/t54SemRir.test.ts.
import { expect, test } from '@playwright/test';
import { responderT3 } from '../fixtures/desenho/t3';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

test('Pallof press sem RIR no JSON: "2 × 10 a 15" e "execução controlada", sem RIR da semana, com o plano já começado', async ({ page }) => {
 test.setTimeout(120_000);
 // Segunda, 08/12/2025: o plano começa hoje (semana 1, que tem RIR da semana).
 await page.clock.install({ time: new Date('2025-12-08T12:00:00') });
 await page.goto('./');
 await page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' }).getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page);
 await expect(page.getByRole('button', { name: /^Começa em/ })).toContainText('Hoje');
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 await page.goto('#treino');
 await page.locator('.tm-card-link').filter({ hasText: 'Lower B' }).first().click();
 await expect(page.getByText('semana 1 de 12')).toBeVisible();
 const pallof = page.locator('.td-linha').filter({ has: page.locator('.td-nome', { hasText: 'Pallof press' }) });
 await expect(pallof.locator('.td-presc')).toHaveText('2 × 10 a 15');
 await expect(pallof.locator('.td-nota')).toHaveText('execução controlada');
 // Os exercícios com RIR no JSON continuam com ele.
 const presc = await page.locator('.td-presc').allTextContents();
 expect(presc.filter(t => t.includes('RIR')).length).toBe(presc.length - 1);
 await page.screenshot({ path: 'test-results/v2-t5-4/lower-b-pallof.png' });
});
