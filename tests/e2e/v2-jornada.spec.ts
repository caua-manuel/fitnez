// Jornada completa a partir do app vazio (regra 4 do dono, rodadas T1.1 a T4): uma captura por tela,
// numerada, em docs/handoffs/v2/jornada-<rodada>/. A rodada vem de JORNADA (ex.: JORNADA=t2 npm run test:jornada).
// Sem JORNADA o teste roda igual, mas guarda as capturas em test-results (fora do Git).
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { responderT3 } from '../fixtures/desenho/t3';
import { descanso, pedirConclusao } from './acoes-execucao-r1';
import { resolveBasePath } from '../../scripts/base-path.ts';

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

const NOMES_T3: Record<string, string> = {
 Q1: 'pergunta-1-objetivo', Q2: 'pergunta-2-experiencia', Q3: 'pergunta-3-dias', Q4: 'pergunta-4-local', Q5: 'pergunta-5-corpo',
 Q6: 'pergunta-6-saude', Q7: 'pergunta-7-dores', Q8: 'pergunta-8-dieta', PlanoPronto: 'plano-pronto',
};

/** Primeiro acesso da T3: Boas-vindas (r2/03), as 8 perguntas (r6/01 a 08) e o Plano pronto (r6/09). Respostas do
 * desenho: 4 dias com jiu-jitsu (e vôlei), academia, "Nenhuma dessas" na saúde. */
async function primeiroAcesso(page: Page) {
 const boasVindas = page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
 await expect(boasVindas.getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await captura(page, 'boas-vindas');
 await boasVindas.getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page, async tela => { await page.evaluate(() => window.scrollTo(0, 0)); await captura(page, NOMES_T3[tela]); });
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 await expect(page.getByRole('heading', { level: 1, name: 'Seu plano está pronto!' })).toHaveCount(0);
}

test('jornada completa a partir do app vazio', async ({ page }) => {
 test.setTimeout(300_000);
 // T5.5: a jornada começa numa terça (o plano começa hoje; a segunda antes do início não é falta).
 await page.clock.install({ time: new Date('2026-12-08T09:00:00') });
 // T5.6: armazenamento vazio e a raiz do app (/Projeto-Treino/), sem hash e sem abrir uma rota direto.
 await page.goto(resolveBasePath({ VITE_BASE_PATH: process.env.VITE_BASE_PATH }));
 expect(new URL(page.url()).hash).toBe('');
 // A configuração dos testes só deixa a marca do "série por série" (issue #27).
 expect(await page.evaluate(() => Object.keys(localStorage).filter(k => !k.endsWith('modo-treino')).length + sessionStorage.length)).toBe(0);
 await primeiroAcesso(page);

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

 // T5.2: abre o treino de hoje (cartão "Hoje"), o mesmo que o Plano pronto e o Início mostram; sem treino hoje, o primeiro.
 const doDia = page.locator('.tm-card', { hasText: 'Hoje' }).locator('.tm-card-link');
 await (await doDia.count() ? doDia.first() : page.locator('.tm-card-link').first()).click();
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
 // T5.5: depois do treino, o Início com 1 de 5 na semana e a aba Treino com "Feito" e "na próxima segunda".
 await page.goto('#inicio');
 await expect(page.getByRole('region', { name: 'Sua semana' })).toContainText('1 de 5');
 await captura(page, 'inicio-treino-feito');
 await page.goto('#treino');
 await expect(page.locator('.tm-card.hoje .tm-hoje')).toHaveText('Feito');
 await captura(page, 'aba-treino-feito');

 await dieta(page);
 await evolucao(page);
 await perfil(page);
});

/** Dieta (T4, html/r3): escolher a opção B do lanche e registrar, abrir Metas e o Fim do dia. */
async function dieta(page: Page) {
 const nav = page.getByRole('navigation', { name: 'Navegação principal' });
 await page.goto('#inicio');
 await nav.getByRole('link', { name: 'Dieta', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Dieta', level: 1 })).toBeVisible();
 await captura(page, 'dieta');
 // T5.2: o fim da Dieta, rolado até o fim, com o texto acima da barra de abas.
 await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
 await captura(page, 'dieta-fim');
 await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
 await page.getByRole('list', { name: 'Refeições' }).getByRole('link', { name: /^Lanche · / }).click();
 await expect(page.getByRole('heading', { name: 'Lanche', level: 1 })).toBeVisible();
 await captura(page, 'refeicao-lanche');
 // T5.1 a: a Refeição mostra só as opções do tipo de dia de hoje. T5.2: o cardápio gerado tem uma por tipo de dia, então
 // a Refeição mostra o prato (nome tirado dos alimentos) sem seletor; com mais de uma opção, a jornada escolhe a B.
 await expect(page.getByText(/^Dia de (treino|descanso)$/)).toHaveCount(0);
 await expect(page.locator('.dv2-op').first()).toBeVisible();
 const radios = page.getByRole('radiogroup', { name: 'Escolha uma opção' }).getByRole('radio');
 if (await radios.count()) {
  const b = radios.nth(Math.min(1, (await radios.count()) - 1));
  await b.click();
  await expect(b).toHaveAttribute('aria-checked', 'true');
 }
 await captura(page, 'refeicao-lanche-opcao');
 // T5.3: com uma opção só o botão diz "Comi isso"; com mais de uma, "Comi esta opção".
 await page.getByRole('button', { name: (await radios.count()) ? 'Comi esta opção' : 'Comi isso', exact: true }).click();
 await expect(page).toHaveURL(/#dieta$/);
 await expect(page.getByRole('img', { name: 'Lanche: registrada' })).toBeVisible();
 await captura(page, 'dieta-lanche-registrado');
 await page.getByRole('link', { name: /^Metas/ }).click();
 await expect(page).toHaveURL(/#dieta\/metas$/);
 await captura(page, 'metas');
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await page.goto('#dieta/fim-do-dia');
 await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^(Faltam \d refeições|Falta 1 refeição|Dia anotado)$/);
 await captura(page, 'fim-do-dia');
}

/** Evolução: registrar o peso. A Evolução do Frango e os Recordes são telas da T5. */
async function evolucao(page: Page) {
 const nav = page.getByRole('navigation', { name: 'Navegação principal' });
 await page.goto('#inicio');
 await nav.getByRole('link', { name: 'Evolução', exact: true }).click();
 await expect(page).toHaveURL(/#evolucao$/);
 await captura(page, 'evolucao');
 // T5: "+ Registrar" do cartão de peso abre o formulário de medidas de sempre.
 await page.getByRole('button', { name: 'Registrar peso e medidas' }).click();
 const form = page.getByRole('dialog', { name: 'Registrar medidas' });
 await form.getByLabel(/^Peso/).fill('70,0');
 await captura(page, 'registrar-peso');
 await form.getByRole('button', { name: 'Salvar medidas' }).click();
 await expect(page.getByText('Medidas de hoje salvas neste aparelho.').first()).toBeVisible();
 await expect(page.getByRole('region', { name: 'Peso' })).toContainText('70,0 kg');
 await captura(page, 'evolucao-com-peso');
 // Evolução do Frango e Recordes (html/r4/02 e 03).
 await page.getByRole('link', { name: /semanas? alcançadas?/ }).click();
 await expect(page).toHaveURL(/evolucao.frango$/);
 await expect(page.getByRole('heading', { level: 1, name: /^[0-9]+ semanas? alcançadas?$/ })).toBeVisible();
 await captura(page, 'evolucao-do-frango');
 await page.getByRole('link', { name: 'Voltar' }).click();
 await page.getByRole('link', { name: /Recordes/ }).click();
 await expect(page).toHaveURL(/evolucao.recordes$/);
 await expect(page.getByRole('heading', { level: 1, name: 'Recordes', exact: true })).toBeVisible();
 await captura(page, 'recordes');
}

/** Perfil: trocar o tema e fazer o backup. */
async function perfil(page: Page) {
 const nav = page.getByRole('navigation', { name: 'Navegação principal' });
 await page.goto('#inicio');
 await nav.getByRole('link', { name: 'Perfil', exact: true }).click();
 await expect(page).toHaveURL(/#perfil$/);
 await captura(page, 'perfil');
 const tema = page.getByRole('group', { name: 'Tema' });
 await tema.getByRole('button', { name: 'Escuro', exact: true }).click();
 await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
 await captura(page, 'perfil-tema-escuro');
 await tema.getByRole('button', { name: 'Claro', exact: true }).click();
 await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
 // T5: Seus dados → Fazer backup abre a folha com Baixar backup.
 await page.getByRole('button', { name: /^Fazer backup/ }).click();
 const baixar = page.waitForEvent('download');
 await page.getByRole('dialog', { name: 'Fazer backup' }).getByRole('button', { name: 'Baixar backup', exact: true }).click();
 expect((await baixar).suggestedFilename()).toMatch(/^treino12-backup-.*\.json$/);
 await captura(page, 'perfil-backup');
}
