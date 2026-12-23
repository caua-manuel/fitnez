// T5.6. Item 1 (erro principal): app vazio abre nas Boas-vindas, em qualquer rota e a cada abertura, até haver plano;
// nenhum plano de exemplo aparece. Item 3: no Safari do iPhone, a linha para instalar antes de montar o plano.
import { expect, test, type Page } from '@playwright/test';
import { resolveBasePath } from '../../scripts/base-path.ts';
import { responderT3 } from '../fixtures/desenho/t3';
import { backupFile, readDb, today } from './support/adr011';

const RAIZ = resolveBasePath({ VITE_BASE_PATH: process.env.VITE_BASE_PATH }); // "/Projeto-Treino/", sem hash
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const LINHA = 'No iPhone, instale antes de montar o plano para não perder nada';
const boasVindas = (page: Page) => page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
/** Nada do plano de exemplo na tela (Início, Perfil ou Treino). */
async function semPlanoDeExemplo(page: Page) {
 await expect(page.locator('main h1.ini-h1')).toHaveCount(0);
 await expect(page.getByText('Meta de exemplo')).toHaveCount(0);
 await expect(page.getByText(/Lower B \(opcional\)/)).toHaveCount(0);
}

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

test.describe('1. app vazio', () => {
 test('armazenamento vazio, raiz sem hash: abre nas Boas-vindas e segue para as 8 perguntas', async ({ page }) => {
  // Contexto novo do Playwright: IndexedDB, localStorage e sessionStorage vazios.
  await page.goto(RAIZ);
  expect(new URL(page.url()).hash).toBe('');
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => !k.endsWith('modo-treino')).length + sessionStorage.length)).toBe(0); // a marca do "série por série" vem da configuração dos testes (issue #27)
  await expect(boasVindas(page)).toBeVisible();
  await expect(boasVindas(page).getByRole('heading', { level: 1, name: 'Oi! Eu sou o Frango.' })).toBeFocused();
  await semPlanoDeExemplo(page);
  await boasVindas(page).getByRole('button', { name: /^Montar meu plano/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Qual é o seu objetivo?' })).toBeVisible();
  await expect(page.getByText('1 de 8')).toBeVisible();
 });

 test('sem plano, as Boas-vindas voltam a cada abertura, em qualquer rota (mesmo com a marca antiga de "já ofereci")', async ({ page }) => {
  await page.goto(RAIZ);
  await expect(boasVindas(page)).toBeVisible();
  // A marca antiga da sessão (treino12:inicio-oferecido) fazia o app cair no Início com o plano de exemplo.
  await page.evaluate(() => sessionStorage.setItem('treino12:inicio-oferecido', '1'));
  await page.reload();
  await expect(boasVindas(page)).toBeVisible();
  await semPlanoDeExemplo(page);
  for (const rota of ['#inicio', '#perfil', '#dieta', '#evolucao', '#treino']) {
   await page.goto(RAIZ + rota);
   await page.reload();
   await expect(boasVindas(page), rota).toBeVisible();
   await semPlanoDeExemplo(page);
  }
 });

 test('"Eu mesmo monto" abre as divisões prontas; voltar ao Início sem plano traz as Boas-vindas de volta', async ({ page }) => {
  await page.goto(RAIZ);
  await boasVindas(page).getByRole('button', { name: /^Eu mesmo monto/ }).click();
  await expect(page).toHaveURL(/#treino\/divisoes$/);
  await expect(boasVindas(page)).toHaveCount(0);
  await page.goto(RAIZ + '#inicio');
  await expect(boasVindas(page)).toBeVisible();
  await semPlanoDeExemplo(page);
 });

 test('com o plano montado, abre no Início (as Boas-vindas não voltam)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto(RAIZ);
  await boasVindas(page).getByRole('button', { name: /^Montar meu plano/ }).click();
  await responderT3(page);
  await page.getByRole('button', { name: 'Começar', exact: true }).click();
  await expect(page.locator('main h1.ini-h1')).toBeVisible();
  await page.goto(RAIZ);
  await expect(page.locator('main h1.ini-h1')).toBeVisible();
  await expect(boasVindas(page)).toHaveCount(0);
 });
});

test.describe('1. restaurar e quem já tem dados', () => {
 test('nas Boas-vindas, "Já tenho um backup" restaura os dados (celular novo ou app instalado no iPhone)', async ({ page }) => {
  await page.goto(RAIZ);
  await boasVindas(page).getByRole('button', { name: 'Já tenho um backup' }).click();
  const folha = page.getByRole('dialog', { name: 'Restaurar um backup' });
  await expect(folha.getByRole('button', { name: 'Escolher arquivo' })).toBeFocused();
  // Arquivo que não é backup: avisa e não muda nada.
  await folha.locator('#backup-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{') });
  await expect(folha.getByRole('alert')).toContainText('não é um backup do Fitnez');
  await expect(folha.getByRole('button', { name: 'Confirmar importação' })).toHaveCount(0);
  const dia = today();
  await folha.locator('#backup-file').setInputFiles({ name: 'meu-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backupFile({ [dia]: { sleep: 8 } }))) });
  await expect(folha.getByText(/^1 dia com dados/)).toBeVisible();
  await folha.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  await page.screenshot({ path: 'test-results/v2-t5-6/restaurar-backup.png' });
  await folha.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
  await expect(boasVindas(page)).toHaveCount(0);
  await expect(page.locator('main h1.ini-h1')).toBeVisible();
  expect((await readDb(page)).history.days[dia]).toBeDefined();
 });

 test('quem tem histórico com a data de início não confirmada ("Decidir depois" no app antigo) não cai nas Boas-vindas', async ({ page }) => {
  const antigo = backupFile({ [today()]: { sleep: 7 } }) as { state: { settings: Record<string, unknown> } };
  antigo.state.settings.startConfirmed = false;
  await page.goto(RAIZ);
  await boasVindas(page).getByRole('button', { name: 'Já tenho um backup' }).click();
  await page.locator('#backup-file').setInputFiles({ name: 'antigo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(antigo)) });
  await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  await expect(page.locator('main h1.ini-h1')).toBeVisible();
  for (const rota of ['', '#perfil', '#treino']) {
   await page.goto(RAIZ + rota);
   await page.reload();
   await expect(page.getByRole('navigation', { name: 'Navegação principal' }), rota || 'raiz').toBeVisible();
   await expect(boasVindas(page)).toHaveCount(0);
  }
 });
});

test.describe('3. iPhone no Safari', () => {
 test.use({ userAgent: IPHONE, hasTouch: true, isMobile: true });
 test('a linha para instalar aparece nas Boas-vindas, com o passo a passo, e não bloqueia', async ({ page }) => {
  await page.goto(RAIZ);
  const nota = boasVindas(page).getByRole('note').filter({ hasText: LINHA });
  await expect(nota).toBeVisible();
  await nota.getByRole('button', { name: 'Ver o passo a passo' }).click();
  const folha = page.getByRole('dialog', { name: 'Instalar na tela inicial' });
  await expect(folha.locator('.ia-steps li')).toHaveCount(3);
  await folha.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  await page.screenshot({ path: 'test-results/v2-t5-6/iphone-passo-a-passo.png' });
  await page.keyboard.press('Escape');
  await expect(folha).toHaveCount(0);
  await page.screenshot({ path: 'test-results/v2-t5-6/iphone-boas-vindas.png', fullPage: true });
  // Não bloqueia: "Montar meu plano" segue direto para as perguntas.
  await boasVindas(page).getByRole('button', { name: /^Montar meu plano/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Qual é o seu objetivo?' })).toBeVisible();
 });
 test('no app instalado (standalone), a linha não aparece', async ({ page }) => {
  await page.addInitScript(() => {
   const original = window.matchMedia.bind(window);
   window.matchMedia = (q: string) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false } as MediaQueryList : original(q));
  });
  await page.goto(RAIZ);
  await expect(boasVindas(page)).toBeVisible();
  await expect(page.getByText(LINHA)).toHaveCount(0);
 });
});

test('3. fora do iPhone (computador ou Android), a linha não aparece', async ({ page }) => {
 await page.goto(RAIZ);
 await expect(boasVindas(page)).toBeVisible();
 await expect(page.getByText(LINHA)).toHaveCount(0);
});
