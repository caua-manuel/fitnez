// T5.1 do redesenho v2: correções da revisão do dono na T4 e T5 (fotos da jornada-t5). Um teste por correção:
// a) opções da Dieta pelo tipo de dia, b) avisos, c) "Esta semana" do Treino concluído, d) "Semana 1 de 12",
// e) espaço embaixo nas telas com barra de abas, f) "Começar treino" no Início antes do início do plano.
// A resposta 3 (calorias com um número só) está em v2-t3-1.spec.ts (a) e tests/unit/primeiroAcesso.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { hrefFor } from '../../src/app/router';
import { DATA_DIETA, backupT4 } from '../fixtures/desenho/t4';
import { DATA_T5, backupT5 } from '../fixtures/desenho/t5';
import { QUARTA, backupSemTreinos, backupT51 } from '../fixtures/desenho/t51';
import { DATA_T3, responderT3 } from '../fixtures/desenho/t3';
import { pedirConclusao } from './acoes-execucao-r1';
import { abrirImportacao } from './support/importacao';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
const SHOTS = 'test-results/v2-t5-1/';

async function semear(page: Page, quando: Date, backup: string) {
 await page.clock.install({ time: quando });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'dados.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
}

const refeicoes = (page: Page) => page.getByRole('list', { name: 'Refeições' });

test('a) Dieta: opções do tipo de dia de hoje, com o nome de cada uma, na lista, na Refeição e no Fim do dia', async ({ page }) => {
 await semear(page, DATA_DIETA, backupT51());
 await page.goto('#dieta');
 await expect(page.getByText('Hoje · dia de treino')).toBeVisible();
 // A lista não mostra mais "Dia de treino ou dia de descanso": só a opção do dia de treino, "Opção A".
 await expect(refeicoes(page)).not.toContainText('Dia de treino');
 await expect(refeicoes(page)).not.toContainText('dia de descanso');
 // T5.2 (item 4): com uma opção só, o título é o nome do prato (não "Opção A") e some o "1 opção".
 const cafe = refeicoes(page).getByRole('link', { name: /^Café da manhã · / });
 await expect(cafe).toContainText('Ovo com pão de forma integral');
 await expect(cafe).toContainText('cerca de 510 kcal');
 await expect(cafe).not.toContainText('opção');
 // Refeição: a opção do dia, com os números de sempre; sem seletor (uma opção só).
 await cafe.click();
 await expect(page.getByRole('radiogroup')).toHaveCount(0);
 await expect(page.getByRole('heading', { level: 2, name: 'Ovo com pão de forma integral' })).toBeVisible();
 await expect(page.locator('.dv2-op')).toContainText('510 kcal · 30 g proteína');
 await expect(page.locator('.dv2-tela')).not.toContainText('Dia de treino');
 // T5.3: com uma opção só, o botão diz "Comi isso".
 await page.getByRole('button', { name: 'Comi isso', exact: true }).click();
 await expect(page).toHaveURL(/#dieta$/);
 await expect(cafe).toContainText('Ovo com pão de forma integral');
 await expect(cafe).toContainText('510 kcal · 30 g proteína');
 // Fim do dia: os botões das refeições que faltam também têm o nome do prato.
 await page.goto('#dieta/fim-do-dia');
 const almoco = page.getByRole('region', { name: 'Almoço' });
 await expect(almoco.getByRole('button')).toHaveText(['Arroz branco com peito de frango', 'Outra coisa']);
 await expect(page.locator('.dv2-tela')).not.toContainText('Dia de treino');
 // Dia de descanso (quarta): a opção do descanso, com os números dela.
 await page.goto(hrefFor({ tab: 'dieta', day: QUARTA }));
 await expect(page.getByText(/· dia de descanso$/)).toBeVisible();
 await expect(refeicoes(page).getByRole('link', { name: /^Café da manhã · / })).toContainText('cerca de 450 kcal');
 await expect(refeicoes(page)).not.toContainText('Dia de descanso');
});

/** Topo do rodapé fixo (botões ou barra de abas) e a caixa do aviso. */
async function avisoEFundo(page: Page, rodape: string) {
 const aviso = page.locator('.ui-toast');
 await expect(aviso).toBeVisible();
 await page.waitForTimeout(450);
 const a = (await aviso.boundingBox())!, r = (await page.locator(rodape).first().boundingBox())!;
 return { avisoFim: a.y + a.height, rodapeTopo: r.y };
}

test('b) avisos: somem em 5 s, somem ao trocar de tela e ficam acima do rodapé fixo', async ({ page }) => {
 await semear(page, DATA_DIETA, backupT4());
 await page.goto('#dieta');
 // Acima da barra de abas.
 await page.getByRole('button', { name: '+ 500 ml' }).click();
 let m = await avisoEFundo(page, '.abas');
 expect(m.avisoFim).toBeLessThanOrEqual(m.rodapeTopo);
 // Some sozinho em cerca de 5 s.
 await page.clock.runFor(4_000);
 await expect(page.locator('.ui-toast')).toBeVisible();
 await page.clock.runFor(1_500);
 await expect(page.locator('.ui-toast')).toHaveCount(0);
 // Some ao trocar de tela.
 await page.getByRole('button', { name: '+ 500 ml' }).click();
 await expect(page.locator('.ui-toast')).toBeVisible();
 await page.clock.runFor(2_000);
 await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Evolução', exact: true }).click();
 await expect(page).toHaveURL(/#evolucao$/);
 await expect(page.locator('.ui-toast')).toHaveCount(0);
 // A ação que mostra o aviso e já troca de tela leva o aviso junto ("Comi esta opção" volta para a Dieta).
 await page.goto(hrefFor({ tab: 'dieta', meal: 'lanche' }));
 await page.getByRole('radiogroup', { name: 'Escolha uma opção' }).getByRole('radio').first().click();
 await page.getByRole('button', { name: 'Comi esta opção' }).click();
 await expect(page).toHaveURL(/#dieta$/);
 await expect(page.locator('.ui-toast')).toContainText('Lanche: registrado');
 // Acima dos botões fixos de rodapé: na Refeição do café (já registrado), "Desmarcar" mostra o aviso e a tela fica,
 // com "Comi isso" (T5.3: uma opção só) e "Comi outra coisa" no rodapé.
 await page.goto(hrefFor({ tab: 'dieta', meal: 'cafe' }));
 await expect(page.getByText('Registrado neste dia')).toBeVisible();
 await page.getByRole('button', { name: 'Desmarcar', exact: true }).click();
 await expect(page.getByRole('button', { name: 'Comi isso', exact: true })).toBeVisible();
 m = await avisoEFundo(page, '.v2-rodape');
 expect(m.avisoFim).toBeLessThanOrEqual(m.rodapeTopo);
 mkdirSync(SHOTS, { recursive: true });
 await page.screenshot({ path: `${SHOTS}b-aviso-acima-do-rodape.png` });
});

test('c) Treino concluído: "Esta semana" é uma linha com os 7 dias', async ({ page }) => {
 await semear(page, DATA_DIETA, backupT4());
 await page.goto(hrefFor({ tab: 'treino', view: 'executar', id: 'PA', day: '2025-12-04' }));
 await page.getByLabel('Carga (kg), série 1').fill('20');
 await page.getByLabel('Repetições, série 1').fill('10');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await pedirConclusao(page);
 await page.getByRole('dialog', { name: 'Concluir o treino?' }).getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page.getByText('Treino concluído!')).toBeVisible();
 const dias = page.locator('.r1-result-week .in-sem');
 await expect(dias).toHaveCount(7);
 const caixas = await dias.evaluateAll(els => els.map(e => e.getBoundingClientRect()).map(r => ({ y: r.y, x: r.x, h: r.height })));
 // Mesma linha: todos com o mesmo topo e da esquerda para a direita.
 for (const c of caixas) expect(Math.abs(c.y - caixas[0]!.y)).toBeLessThanOrEqual(1);
 for (let i = 1; i < 7; i++) expect(caixas[i]!.x).toBeGreaterThan(caixas[i - 1]!.x);
 expect(caixas[0]!.h).toBeLessThan(60);
 // As letras dos dias, como no desenho (S T Q Q S S D).
 await expect(page.locator('.r1-result-week .in-sem-dia')).toHaveText(['S', 'T', 'Q', 'Q', 'S', 'S', 'D']);
 mkdirSync(SHOTS, { recursive: true });
 await page.locator('.r1-result-week').screenshot({ path: `${SHOTS}c-esta-semana.png` });
});

test('d) a semana mostrada começa em 1: Evolução, Evolução do Frango e Perfil', async ({ page }) => {
 await semear(page, DATA_T5, backupSemTreinos());
 await page.goto('#evolucao');
 await expect(page.getByRole('link', { name: /Frango · semana 1 de 12/ })).toBeVisible();
 await expect(page.locator('main')).not.toContainText('semana 0');
 await page.goto('#evolucao/frango');
 await expect(page.getByRole('heading', { level: 1, name: 'Semana 1 de 12', exact: true })).toBeVisible();
 await expect(page.getByRole('list', { name: 'Estágios do Frango' }).getByRole('listitem').first()).toContainText('Semana 1');
 await page.goto('#perfil');
 await expect(page.getByRole('link', { name: /Frango · semana 1 de 12/ })).toBeVisible();
 // Com 3 semanas cumpridas (dados do desenho), a semana mostrada é a 4; o estágio continua "Frango focado".
 await semear(page, DATA_T5, backupT5());
 await page.goto('#evolucao/frango');
 await expect(page.getByRole('heading', { level: 1, name: 'Semana 4 de 12', exact: true })).toBeVisible();
});

/** Fim do conteúdo (textos, imagens e controles) com a página rolada até o fim, e o topo da barra de abas. */
async function fimDaPagina(page: Page) {
 return page.evaluate(() => {
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  const abas = document.querySelector('.abas')!.getBoundingClientRect();
  let fim = 0;
  for (const el of document.querySelectorAll<HTMLElement>('main#conteudo *')) {
   if (el.closest('.abas, .visually-hidden, .ui-toast-wrap')) continue;
   const proprio = [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()) || /^(IMG|SVG|INPUT|BUTTON|A|SELECT|TEXTAREA)$/i.test(el.tagName);
   if (!proprio) continue;
   const st = getComputedStyle(el);
   if (st.visibility === 'hidden' || st.display === 'none' || st.position === 'fixed') continue;
   const r = el.getBoundingClientRect();
   if (r.width < 2 || r.height < 2) continue;
   fim = Math.max(fim, r.bottom);
  }
  return { fim, abasTopo: abas.top };
 });
}

const h1 = (nome: string) => (p: Page) => p.getByRole('heading', { level: 1, name: nome, exact: true });
const TELA: Record<string, (p: Page) => ReturnType<Page['locator']>> = {
 '#inicio': p => p.locator('.ini-pagina'), '#treino': h1('Treino'), '#dieta': h1('Dieta'), '#evolucao': h1('Evolução'),
 '#evolucao/recordes': h1('Recordes'), '#evolucao/mais': h1('Mais dados da Evolução'), '#perfil': h1('Perfil'),
};

test('e) todas as telas com barra de abas terminam acima dela', async ({ page }) => {
 test.setTimeout(120_000);
 await semear(page, DATA_T5, backupT5());
 mkdirSync(SHOTS, { recursive: true });
 for (const [rota, nome] of [['#inicio', 'inicio'], ['#treino', 'treino'], ['#dieta', 'dieta'], ['#evolucao', 'evolucao'], ['#evolucao/recordes', 'recordes'], ['#evolucao/mais', 'mais-dados-da-evolucao'], ['#perfil', 'perfil']] as const) {
  await page.goto(rota);
  await expect(page.locator('.abas')).toBeVisible();
  // T5.9: um elemento que só existe nesta tela (o título; no Início, a página dele), e não o h1 da tela anterior.
  await expect(TELA[rota](page)).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.waitForTimeout(400);
  const { fim, abasTopo } = await fimDaPagina(page);
  await page.screenshot({ path: `${SHOTS}e-${nome}-fim.png` });
  await page.screenshot({ path: `${SHOTS}e-${nome}-inteira.png`, fullPage: true });
  expect(fim, `${rota}: o fim do conteúdo fica acima da barra de abas`).toBeLessThanOrEqual(abasTopo - 8);
 }
});

test('f) Início antes do início do plano: o botão diz "Começar treino" e abre o treino', async ({ page }) => {
 test.setTimeout(120_000);
 await page.clock.install({ time: DATA_T3 });
 await page.goto('./');
 await page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' }).getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page);
 // T5.3: o plano começa hoje por padrão; este teste é do plano que ainda não começou, então escolhe a próxima segunda.
 await page.getByRole('button', { name: /^Começa em/ }).click();
 await page.getByRole('radio', { name: /^Na próxima segunda/ }).click();
 await page.getByRole('button', { name: 'Pronto', exact: true }).click();
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 const hoje = page.locator('.ini-hoje');
 await expect(hoje.getByRole('button', { name: 'Começar treino', exact: true })).toBeVisible();
 await expect(page.getByRole('button', { name: 'Começar o plano hoje' })).toHaveCount(0);
 await hoje.getByRole('button', { name: 'Começar treino', exact: true }).click();
 const folha = page.getByRole('dialog', { name: 'Começar o plano nesta semana?' });
 await folha.getByRole('button', { name: 'Começar treino', exact: true }).click();
 await expect(page).toHaveURL(/\/executar\?dia=2025-12-04/);
});
