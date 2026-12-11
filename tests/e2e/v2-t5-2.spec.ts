// T5.2 do redesenho v2: rodada corretiva do dono. Um teste por item:
// 1) divisão x dia da semana (fonte única, semana começando pelo treino A), 2) dica da refeição pelo treino do dia,
// 3) ofensiva ao concluir, 4) cardápio com uma opção só, 5) porções, 6) espaço embaixo da barra de abas, 7) água.
// O item 8 (telas antigas apagadas) está no relatório (RELATORIO-T5.2.md); os testes antigos seguem passando.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { hrefFor } from '../../src/app/router';
import { DATA_DIETA } from '../fixtures/desenho/t4';
import { DATA_T5, backupT5 } from '../fixtures/desenho/t5';
import { backupT51 } from '../fixtures/desenho/t51';
import { responderT3 } from '../fixtures/desenho/t3';
import { pedirConclusao } from './acoes-execucao-r1';
import { abrirImportacao } from './support/importacao';

/** Nomes das refeições na tela (src/features/v2/dieta/comum.tsx). */
const NOME_REFEICAO: Record<string, string> = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche', pos: 'Pós-treino', jantar: 'Jantar' };

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
const SHOTS = 'test-results/v2-t5-2/';
/** Segunda, 8 de dezembro de 2025: o primeiro dia da semana do plano. */
const SEGUNDA = new Date('2025-12-08T12:00:00');

async function semear(page: Page, quando: Date, backup: string) {
 await page.clock.install({ time: quando });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'dados.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
}

/** Primeiro acesso com as respostas do desenho (4 dias, jiu-jitsu na quarta, vôlei no sábado) até o Plano pronto. */
async function montarPlano(page: Page) {
 await page.clock.install({ time: SEGUNDA });
 await page.goto('./');
 await page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' }).getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page);
 await expect(page.getByRole('heading', { level: 1, name: 'Seu plano está pronto!' })).toBeVisible();
}

// T5.3 (resposta 1 do dono): a semana não começa mais pelo Upper A; fica seg Lower A, ter Upper A, qui Lower B, sex Upper B.
// O teste 1/2/3 foi reescrito com a semana nova, com as mesmas verificações (todas as telas dizem o mesmo treino).
test('1, 2 e 3) todas as telas dizem o mesmo treino do dia; a dica segue o treino; a ofensiva conta', async ({ page }) => {
 test.setTimeout(120_000);
 await montarPlano(page);
 // Plano pronto: Lower A na segunda; pernas nunca na véspera do jiu-jitsu (terça) nem do vôlei (sexta).
 const dias = await page.getByRole('list', { name: 'Semana' }).getByRole('listitem').evaluateAll(els => els.map(e => e.getAttribute('aria-label') ?? ''));
 expect(dias[0]).toBe('segunda: Lower A');
 const treinos = dias.map(d => d.split(': ')[1]).filter(t => /Upper|Lower/.test(t));
 expect(treinos).toEqual(['Lower A', 'Upper A', 'Lower B', 'Upper B']);
 expect(dias[1]).not.toMatch(/Lower/);
 expect(dias[4]).not.toMatch(/Lower/);
 // Item 4: sem "A, B e C" no Plano pronto.
 await expect(page.locator('body')).not.toContainText('A, B e C');
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 // Início: o treino de hoje (segunda) é o Lower A.
 const hoje = page.locator('.ini-hoje');
 await expect(hoje.getByRole('heading', { level: 2 })).toHaveText('Lower A');
 // Aba Treino: a faixa da semana e o cartão "Hoje" dizem o mesmo.
 await page.goto('#treino');
 await expect(page.getByRole('img', { name: 'segunda: Lower A' })).toBeVisible();
 await expect(page.locator('.tm-card', { hasText: 'Hoje' })).toContainText('Lower A');
 // Faz o treino do dia e conclui: o Treino concluído diz "Lower A · segunda", como o Plano pronto.
 await page.goto('#inicio');
 await hoje.getByRole('link', { name: 'Começar treino' }).or(hoje.getByRole('button', { name: 'Começar treino' })).click();
 const folha = page.getByRole('dialog', { name: 'Começar o plano nesta semana?' });
 // T5.9: espera a folha OU a execução abrir antes de decidir (antes, isVisible() logo após o toque podia ver nada ainda).
 await expect(folha.or(page.getByRole('button', { name: 'Série 1 concluída' }))).toBeVisible();
 if (await folha.isVisible()) await folha.getByRole('button', { name: 'Começar treino', exact: true }).click();
 await expect(page).toHaveURL(/\/executar\?dia=2025-12-08/);
 await page.getByLabel('Carga (kg), série 1').fill('20');
 await page.getByLabel('Repetições, série 1').fill('10');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await pedirConclusao(page);
 await page.getByRole('dialog', { name: 'Concluir o treino?' }).getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page.getByText('Treino concluído!')).toBeVisible();
 await expect(page.locator('main')).toContainText(/Lower A · segunda/);
 // 2) A dica segue o treino feito: aqui o treino do dia (Lower A), então sem "Meta ajustada". O caso de um Upper feito
 // num dia de perna (a dica de perna some e aparece "Meta ajustada") está em v2-t5-3.spec.ts.
 await page.goto('#dieta');
 await expect(page.getByRole('heading', { level: 1, name: 'Dieta' })).toBeVisible();
 await expect(page.getByText(/^Meta ajustada/)).toHaveCount(0);
 // 3) A ofensiva já mostra 1 dia (e maior ofensiva 1) depois de concluir o treino do plano.
 await page.goto('#evolucao/frango');
 const numero = (t: string) => page.locator('.ev2-numero', { hasText: t }).locator('dd');
 await expect(numero('dias de ofensiva')).toHaveText('1');
 await expect(numero('maior ofensiva')).toHaveText('1');
 mkdirSync(SHOTS, { recursive: true });
 await page.screenshot({ path: `${SHOTS}3-ofensiva.png` });
});

test('4 e 5) cardápio gerado de verdade: nome do prato, sem "1 opção", sem seletor e porções sem repetir a medida', async ({ page }) => {
 test.setTimeout(120_000);
 await montarPlano(page);
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 await page.goto('#dieta');
 const lista = page.getByRole('list', { name: 'Refeições' });
 await expect(lista.getByRole('link').first()).toBeVisible();
 await expect(lista).not.toContainText(/Opção [ABC]/);
 await expect(lista).not.toContainText('1 opção');
 const links = await lista.getByRole('link').evaluateAll(els => els.map(e => e.getAttribute('href') ?? ''));
 mkdirSync(SHOTS, { recursive: true });
 for (const href of links) {
  await page.goto(href);
  // T5.9: o título da refeição confirma que a tela é a desta refeição, e não a anterior, antes de ler os itens.
  await expect(page.getByRole('heading', { level: 1, name: NOME_REFEICAO[href.split('?')[0].split('/').pop()!], exact: true })).toBeVisible();
  await expect(page.locator('.dv2-op').first()).toBeVisible();
  // Uma opção só: sem "Escolha uma opção" e sem seletor; o título é o nome do prato.
  await expect(page.getByRole('radiogroup')).toHaveCount(0);
  await expect(page.getByText('Escolha uma opção')).toHaveCount(0);
  await expect(page.locator('.dv2-op h2')).not.toHaveText(/^Opção [ABC]$/);
  // Porções: nunca "(1 lata = 85 g): 85 g" nem "(ml): 200 ml".
  const itens = await page.locator('.dv2-item > span').allTextContents();
  expect(itens.length).toBeGreaterThan(0);
  for (const t of itens) {
   expect(t, t).not.toMatch(/=\s*\d+(,\d+)?\s*(g|ml)\)\s*:/);
   expect(t, t).not.toContain('(ml)');
  }
  await page.screenshot({ path: `${SHOTS}4-${href.split('/').pop()}.png` });
 }
});

/** Fim do conteúdo com a página rolada até o fim, e o topo da barra de abas (o mesmo cálculo da T5.1 e). */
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
  return { fim, abasTopo: abas.top, alturaAbas: abas.height };
 });
}

test('6) o texto do fim da tela fica acima da barra de abas, com respiro, em todas as telas com barra', async ({ page }) => {
 test.setTimeout(120_000);
 await semear(page, DATA_T5, backupT5());
 mkdirSync(SHOTS, { recursive: true });
 for (const [rota, nome] of [['#inicio', 'inicio'], ['#treino', 'treino'], ['#dieta', 'dieta'], ['#evolucao', 'evolucao'], ['#evolucao/recordes', 'recordes'], ['#evolucao/mais', 'mais-dados-da-evolucao'], ['#perfil', 'perfil']] as const) {
  await page.goto(rota);
  await expect(page.locator('.abas')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.waitForTimeout(400);
  const { fim, abasTopo, alturaAbas } = await fimDaPagina(page);
  // O espaço reservado cobre a barra inteira (altura medida, até 72 px) e ainda sobra respiro.
  expect(alturaAbas).toBeLessThanOrEqual(72);
  expect(fim, `${rota}: o fim do conteúdo fica acima da barra de abas, com respiro`).toBeLessThanOrEqual(abasTopo - 24);
  await page.screenshot({ path: `${SHOTS}6-${nome}-fim.png` });
 }
});

test('7) água no mesmo formato no Início, na Dieta e no Fim do dia (L com vírgula)', async ({ page }) => {
 await semear(page, DATA_DIETA, backupT51());
 await page.goto('#inicio');
 const inicio = page.locator('.ini-resumo-v').filter({ hasText: /L/ }).first();
 await expect(inicio).toHaveText(/^\d+(,\d)? L de \d+(,\d)? L$/);
 await expect(inicio).not.toContainText(',0 L');
 await page.goto('#dieta');
 await expect(page.locator('.dv2-agua-v')).toHaveText(/^\d+(,\d)? de \d+(,\d)? L$/);
 await page.goto('#dieta/fim-do-dia');
 await expect(page.locator('.dv2-agua-v')).toHaveText(/^Faltam \d+(,\d)? L de água$/);
 await expect(page.locator('main')).not.toContainText(/\d ml de água/);
});
