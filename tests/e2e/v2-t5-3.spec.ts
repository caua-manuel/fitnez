// T5.3 do redesenho v2 (acabamento): respostas do dono às 4 perguntas do RELATORIO-T5.2 e os 3 acabamentos. Um teste
// por item: 1) semana sem domingo (seg Lower A, ter Upper A, qui Lower B, sex Upper B), 2) "Meta ajustada" quando o
// treino feito muda a meta, 3) texto da pergunta 8, 4) o plano começa hoje; foto do prato, "ainda estão em revisão" e
// "Comi isso". As regras puras estão em tests/unit/t53Acabamento.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { hrefFor } from '../../src/app/router';
import { fotoDoPrato } from '../../src/domain/dietaV2';
import { DATA_T5, backupT5 } from '../fixtures/desenho/t5';
import { responderT3 } from '../fixtures/desenho/t3';
import { pedirConclusao } from './acoes-execucao-r1';
import { abrirImportacao } from './support/importacao';

/** Nomes das refeições na tela (src/features/v2/dieta/comum.tsx). */
const NOME_REFEICAO: Record<string, string> = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche', pos: 'Pós-treino', jantar: 'Jantar' };

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
const SHOTS = 'test-results/v2-t5-3/';
/** Segunda, 8 de dezembro de 2025, e quarta, 10 de dezembro (dia de jiu-jitsu nas respostas do desenho). */
const SEGUNDA = new Date('2025-12-08T12:00:00');
const QUARTA = new Date('2025-12-10T12:00:00');

async function state(page: Page): Promise<any> {
 return page.evaluate(async () => {
  const dbs = await indexedDB.databases();
  const name = dbs.find(d => d.name?.startsWith('treino12:'))!.name!;
  return new Promise((resolve, reject) => {
   const req = indexedDB.open(name);
   req.onerror = () => reject(req.error);
   req.onsuccess = () => {
    const db = req.result; const get = db.transaction(['state']).objectStore('state').get('active');
    get.onsuccess = () => { db.close(); resolve(get.result); }; get.onerror = () => reject(get.error);
   };
  });
 });
}

/** Primeiro acesso com as respostas do desenho (4 dias, jiu-jitsu na quarta, vôlei no sábado) até o Plano pronto. */
async function montarPlano(page: Page, quando: Date, antes?: (tela: string) => Promise<void>) {
 await page.clock.install({ time: quando });
 await page.goto('./');
 await page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' }).getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page, antes);
 await expect(page.getByRole('heading', { level: 1, name: 'Seu plano está pronto!' })).toBeVisible();
}

async function concluirSerieUm(page: Page) {
 await page.getByLabel('Carga (kg), série 1').fill('20');
 await page.getByLabel('Repetições, série 1').fill('10');
 await page.getByRole('button', { name: 'Série 1 concluída' }).click();
 await pedirConclusao(page);
 await page.getByRole('dialog', { name: 'Concluir o treino?' }).getByRole('button', { name: 'Concluir assim mesmo', exact: true }).click();
 await expect(page.getByText('Treino concluído!')).toBeVisible();
}

test('1, 2 e 4) semana sem domingo, o plano começa hoje e a Dieta avisa "Meta ajustada" quando o treino feito muda a meta', async ({ page }) => {
 test.setTimeout(120_000);
 await montarPlano(page, SEGUNDA);
 mkdirSync(SHOTS, { recursive: true });
 // 1) Plano pronto: seg Lower A, ter Upper A, qui Lower B, sex Upper B; nada de treino no domingo.
 const dias = await page.getByRole('list', { name: 'Semana' }).getByRole('listitem').evaluateAll(els => els.map(e => e.getAttribute('aria-label') ?? ''));
 expect(dias[0]).toBe('segunda: Lower A');
 expect(dias[1]).toBe('terça: Upper A');
 expect(dias[3]).toBe('quinta: Lower B');
 expect(dias[4]).toBe('sexta: Upper B');
 expect(dias[6]).not.toMatch(/Upper|Lower/);
 // 4) Começa hoje (segunda, 08/12), não na segunda seguinte.
 await expect(page.getByRole('button', { name: /^Começa em/ })).toContainText('Hoje, 08/12');
 await page.screenshot({ path: `${SHOTS}1-plano-pronto.png`, fullPage: true });
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 const s = await state(page);
 expect(s.settings.start).toBe('2025-12-08');
 // Início: hoje é o Lower A.
 await expect(page.locator('.ini-hoje').getByRole('heading', { level: 2 })).toHaveText('Lower A');
 // 2) Em vez do Lower A, a pessoa faz o Upper A hoje.
 const upperA = Object.entries(s.catalog.plan.sess as Record<string, { name: string }>).find(([, v]) => v.name === 'Upper A')![0];
 await page.goto(hrefFor({ tab: 'treino', view: 'executar', id: upperA, day: '2025-12-08' }));
 await concluirSerieUm(page);
 await page.goto('#dieta');
 await expect(page.getByText('Meta ajustada: você fez Upper hoje', { exact: true })).toBeVisible();
 await page.screenshot({ path: `${SHOTS}2-meta-ajustada.png` });
 // A dica de perna some da refeição (dia de Upper).
 await page.goto(hrefFor({ tab: 'dieta', meal: 'lanche' }));
 await expect(page.getByRole('heading', { level: 1, name: 'Lanche' })).toBeVisible();
 await expect(page.locator('main')).not.toContainText('Dia de perna');
});

test('2) sem linha "Meta ajustada" quando a pessoa faz o treino do dia', async ({ page }) => {
 test.setTimeout(120_000);
 await montarPlano(page, SEGUNDA);
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 const hoje = page.locator('.ini-hoje');
 await hoje.getByRole('link', { name: 'Começar treino' }).or(hoje.getByRole('button', { name: 'Começar treino' })).click();
 await expect(page).toHaveURL(/\/executar\?dia=2025-12-08/);
 await concluirSerieUm(page);
 await expect(page.locator('main')).toContainText(/Lower A · segunda/);
 await page.goto('#dieta');
 await expect(page.getByRole('heading', { level: 1, name: 'Dieta' })).toBeVisible();
 await expect(page.getByText(/^Meta ajustada/)).toHaveCount(0);
});

test('3) pergunta 8: "Uma sugestão por refeição, que você pode trocar quando quiser"', async ({ page }) => {
 test.setTimeout(120_000);
 let viu = false;
 await montarPlano(page, SEGUNDA, async tela => {
  if (tela !== 'Q8') return;
  const opcao = page.getByRole('switch', { name: /^Quero um cardápio pronto/ });
  await expect(opcao).toContainText('Uma sugestão por refeição, que você pode trocar quando quiser');
  await expect(page.locator('body')).not.toContainText('Opções A, B e C');
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}3-pergunta-8.png` });
  viu = true;
 });
 expect(viu).toBe(true);
});

test('4) numa quarta, o plano começa hoje; "Mudar" ainda deixa escolher outra data', async ({ page }) => {
 test.setTimeout(120_000);
 await montarPlano(page, QUARTA);
 const data = page.getByRole('button', { name: /^Começa em/ });
 await expect(data).toContainText('Hoje, 10/12');
 await data.click();
 const folha = page.getByRole('dialog', { name: 'Começar quando?' });
 await expect(folha.getByRole('radio', { name: 'Hoje, quarta (10/12)' })).toHaveAttribute('aria-checked', 'true');
 await expect(folha.getByRole('radio', { name: 'Na próxima segunda (15/12)' })).toBeVisible();
 await expect(folha.getByRole('radio', { name: 'Outra data' })).toBeVisible();
 await expect(folha).not.toContainText('sempre começa numa segunda');
 mkdirSync(SHOTS, { recursive: true });
 await page.screenshot({ path: `${SHOTS}4-comecar-quando.png` });
 await folha.getByRole('button', { name: 'Pronto', exact: true }).click();
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 // Grava a segunda desta semana (de onde as semanas contam): o plano vale desde hoje, sem a folha de começar.
 expect((await state(page)).settings.start).toBe('2025-12-08');
 await expect(page.getByRole('dialog', { name: 'Começar o plano nesta semana?' })).toHaveCount(0);
});

test('acabamentos: foto que combina com o prato (ou o Frango), "ainda estão em revisão" e "Comi isso" com uma opção só', async ({ page }) => {
 test.setTimeout(120_000);
 await montarPlano(page, SEGUNDA);
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 await page.goto('#dieta');
 const lista = page.getByRole('list', { name: 'Refeições' });
 await expect(lista.getByRole('link').first()).toBeVisible();
 const links = await lista.getByRole('link').evaluateAll(els => els.map(e => e.getAttribute('href') ?? ''));
 mkdirSync(SHOTS, { recursive: true });
 for (const href of links) {
  await page.goto(href);
  // T5.9: o título da refeição confirma que a tela é a desta refeição, e não a anterior, antes de ler os itens.
  await expect(page.getByRole('heading', { level: 1, name: NOME_REFEICAO[href.split('?')[0].split('/').pop()!], exact: true })).toBeVisible();
  await expect(page.locator('.dv2-op').first()).toBeVisible();
  const itens = await page.locator('.dv2-item > span').allTextContents();
  const esperada = fotoDoPrato(itens);
  await expect(page.locator('.dv2-foto img')).toHaveAttribute('src', esperada ? new RegExp(`img/meal/${esperada}\\.jpg$`) : /img\/frango\/frango-refeicao\.webp$/);
  // Uma opção só: "Comi isso"; "Comi esta opção" só com mais de uma.
  await expect(page.getByRole('button', { name: 'Comi isso', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Comi esta opção' })).toHaveCount(0);
  await expect(page.locator('main')).toContainText('Os valores ainda estão em revisão.');
  await expect(page.locator('main')).not.toContainText('a verificar');
  await page.screenshot({ path: `${SHOTS}5-${href.split('/').pop()}.png` });
 }
});

test('acabamentos: com mais de uma opção, o botão continua "Comi esta opção"', async ({ page }) => {
 await page.clock.install({ time: DATA_T5 });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'dados.json', mimeType: 'application/json', buffer: Buffer.from(backupT5()) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
 await page.goto(hrefFor({ tab: 'dieta', meal: 'lanche' }));
 await expect(page.getByRole('radiogroup')).toBeVisible();
 await expect(page.getByRole('button', { name: 'Comi esta opção' })).toBeVisible();
 await expect(page.getByRole('button', { name: 'Comi isso', exact: true })).toHaveCount(0);
});
