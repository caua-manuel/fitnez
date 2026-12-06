// Jornada completa a partir do app vazio (regra 4 do dono, rodadas T1.1 a T3): uma captura por tela,
// numerada, em docs/handoffs/v2/jornada-<rodada>/. A rodada vem de JORNADA (ex.: JORNADA=t2 npm run test:jornada).
// Sem JORNADA o teste roda igual, mas guarda as capturas em test-results (fora do Git).
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { descanso, pedirConclusao } from './acoes-execucao-r1';

const rodada = process.env.JORNADA;
const pasta = fileURLToPath(rodada ? new URL(`../../docs/handoffs/v2/jornada-${rodada}/`, import.meta.url) : new URL('../../test-results/jornada/', import.meta.url));

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: 'light', locale: 'pt-BR' });

let n = 0;
async function captura(page: Page, nome: string) {
 n += 1;
 await page.evaluate(async () => { await document.fonts.ready; });
 await page.waitForTimeout(350);
 mkdirSync(pasta, { recursive: true });
 await page.screenshot({ path: `${pasta}${String(n).padStart(2, '0')}-${nome}.png`, animations: 'disabled', caret: 'hide' });
}

const wiz = (page: Page) => page.locator('.as[role=dialog]');
const continuar = (page: Page) => wiz(page).getByRole('button', { name: 'Continuar' }).click();

/** Primeiro acesso até a T2: Boas-vindas nova (r2/03) e as perguntas do assistente antigo (a T3 troca pelas 8 perguntas novas). */
async function primeiroAcessoAntigo(page: Page) {
 const boasVindas = page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
 await expect(boasVindas.getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await captura(page, 'boas-vindas');
 await boasVindas.getByRole('button', { name: /^Montar meu plano/ }).click();
 await wiz(page).getByText('Nenhuma dessas', { exact: false }).click();
 await captura(page, 'primeiro-acesso-seguranca');
 await continuar(page);
 await wiz(page).getByText('Perder gordura', { exact: true }).click(); await continuar(page);
 await wiz(page).getByText('Nunca treinei').click(); await continuar(page);
 await captura(page, 'primeiro-acesso-dias');
 await continuar(page);
 await continuar(page);
 await wiz(page).getByRole('button', { name: 'Pular' }).click();
 await wiz(page).getByRole('button', { name: 'Pular' }).click();
 await expect(wiz(page).getByRole('heading', { level: 1, name: 'Começar quando?' })).toBeVisible();
 await page.keyboard.press('Enter');
 await expect(wiz(page).getByRole('heading', { level: 1, name: 'Seu plano' })).toBeVisible();
 await captura(page, 'plano-pronto');
 await wiz(page).getByRole('button', { name: 'Começar o plano' }).click();
 await expect(wiz(page)).toHaveCount(0);
}

test('jornada completa a partir do app vazio', async ({ page }) => {
 test.setTimeout(180_000);
 await page.goto('./');
 await primeiroAcessoAntigo(page);

 await page.goto('#inicio');
 const nav = page.getByRole('navigation', { name: 'Navegação principal' });
 await expect(nav).toBeVisible();
 await captura(page, 'inicio');

 await nav.getByRole('link', { name: 'Treino', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Treino', level: 1 })).toBeVisible();
 await captura(page, 'aba-treino');

 await page.getByRole('link', { name: /Divisões prontas/ }).click();
 await expect(page).toHaveURL(/#treino\/divisoes$/);
 await captura(page, 'divisoes-prontas');
 await page.goBack();

 await page.locator('.tm-card-link').first().click();
 await expect(page).toHaveURL(/#treino\/[^/]+$/);
 await captura(page, 'detalhe-do-treino');

 await page.getByRole('link', { name: /^(Começar treino|Continuar treino)$/ }).click();
 await expect(page).toHaveURL(/\/executar\?dia=/);
 await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
 await captura(page, 'execucao');

 const kg = page.getByLabel('Carga (kg), série 1');
 if (await kg.count()) await kg.fill('20');
 const reps = page.getByLabel('Repetições, série 1');
 if (await reps.count()) await reps.fill('10');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await expect(descanso(page)).toBeVisible();
 await captura(page, 'descanso');

 await pedirConclusao(page);
 const confirmar = page.getByRole('dialog', { name: 'Concluir o treino?' });
 await expect(confirmar).toBeVisible();
 await captura(page, 'concluir-confirmacao');
 await confirmar.getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page).toHaveURL(/\/concluido\?dia=/);
 await expect(page.getByText('Treino concluído!')).toBeVisible();
 await captura(page, 'treino-concluido');
});
