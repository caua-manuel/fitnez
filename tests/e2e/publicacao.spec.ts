import { test, expect, type Page } from '@playwright/test';
import { backupFile, importBackup } from './support/adr011';

// Primeira abertura guiada e "Apagar todos os meus dados". Nenhum dado pessoal: tudo sintético.
const stored = (page: Page) => page.evaluate(async () => {
 const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12'))!.name!;
 const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 const state: any = await new Promise((res, rej) => { const r = db.transaction('state').objectStore('state').get('active'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 db.close();
 return state;
});
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
// T2: as Boas-vindas v2 (html/r2/03). "Usar o plano padrão" e "Decidir depois" saíram (Funções sem lugar, RELATORIO-T2):
// a data de início se escolhe no Início ("Começar o plano hoje") ou no Perfil ("Meu plano"), com as mesmas regras.
const welcome = (page: Page) => page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
// T5.6: sem plano, o app não mostra nem deixa confirmar o plano de exemplo: as Boas-vindas ficam em qualquer rota e
// voltam a cada abertura, até a pessoa montar o plano (ou restaurar um backup).
/** Nada do plano de exemplo na tela. */
async function semPlanoDeExemplo(page: Page) {
 await expect(page.locator('main h1.ini-h1')).toHaveCount(0);
 await expect(page.getByText('Meta de exemplo')).toHaveCount(0);
 await expect(page.getByText(/Lower B \(opcional\)/)).toHaveCount(0);
}

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 page.on('pageerror', e => errors.push(e.message));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem erros de console').toEqual([]); });

test('Primeira abertura: usuário novo vê o assistente de início', async ({ page }) => {
 await page.goto('./');
 const dialog = welcome(page);
 await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('heading', { level: 1, name: 'Oi! Eu sou o Frango.' })).toBeFocused();
 await expect(dialog.getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await expect(dialog.getByRole('button', { name: /^Eu mesmo monto/ })).toBeVisible();
 await expect(dialog.getByRole('button', { name: 'Usar o plano padrão' })).toHaveCount(0);
 await expect(dialog.getByText('não substitui nutricionista, médico ou educador físico', { exact: false })).toBeVisible();
 expect((await stored(page)).settings.startConfirmed).toBe(false);
 expect(await noHScroll(page)).toBe(true);
});

test('Primeira abertura: o plano de exemplo não aparece nem é confirmado; o Início e o Perfil ficam atrás das Boas-vindas', async ({ page }) => {
 await page.goto('./');
 await expect(welcome(page)).toBeVisible();
 const before = (await stored(page)).settings.start;
 for (const rota of ['#inicio', '#perfil']) {
  await page.goto(rota); await page.reload();
  await expect(welcome(page), rota).toBeVisible();
  await semPlanoDeExemplo(page);
 }
 const s = await stored(page);
 expect(s.settings.startConfirmed).toBe(false);
 expect(s.settings.start).toBe(before);
});

test('Data de início no Perfil (com plano): outra data usa a segunda da semana', async ({ page }) => {
 // T5.6: o Perfil só abre com plano; aqui, um plano sintético restaurado pelas Boas-vindas.
 await importBackup(page, backupFile());
 await page.goto('#perfil');
 await page.getByRole('button', { name: /Meu plano/ }).click();
 const dlg = page.getByRole('dialog', { name: 'Data de início do plano' });
 await dlg.getByLabel('Data de início').fill('2030-03-13');
 await dlg.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(dlg).toHaveCount(0);
 await expect.poll(async () => (await stored(page)).settings.startConfirmed).toBe(true);
 expect((await stored(page)).settings.start).toBe('2030-03-11');
 await page.evaluate(() => sessionStorage.clear());
 await page.reload();
 await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeVisible();
 await expect(welcome(page)).toHaveCount(0);
});

test('Primeira abertura: sem escolher nada fica sem confirmar e as Boas-vindas voltam a cada abertura', async ({ page }) => {
 await page.goto('./');
 await expect(welcome(page)).toBeVisible();
 await expect(welcome(page).getByRole('button', { name: 'Decidir depois' })).toHaveCount(0);
 expect((await stored(page)).settings.startConfirmed).toBe(false);
 await page.reload();
 await expect(welcome(page)).toBeVisible();
 await page.evaluate(() => sessionStorage.clear());
 await page.reload();
 await expect(welcome(page)).toBeVisible();
 await semPlanoDeExemplo(page);
 expect((await stored(page)).settings.startConfirmed).toBe(false);
});

test.describe('Apagar todos os meus dados', () => {
 async function prepare(page: Page) {
  // T5.6: o Perfil só abre com plano; o plano e o nome chegam por um backup sintético restaurado nas Boas-vindas.
  await importBackup(page, backupFile());
  await page.goto('#perfil');
  await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Editar perfil' }).click();
  await page.getByLabel('Seu nome').fill('Teste Sintético');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect.poll(async () => (await stored(page)).settings.profile?.name).toBe('Teste Sintético');
  await page.evaluate(() => sessionStorage.setItem('treino12:cursor:x:y', '1'));
 }
 // T5: "Apagar todos os dados" é a última linha de "Seus dados" no Perfil v2 (html/r4/04), com a mesma confirmação.
 const linha = (page: Page) => page.getByRole('button', { name: /^Apagar todos os dados/ });
 const open = (page: Page) => linha(page).click();
 const first = (page: Page) => page.getByRole('dialog', { name: 'Apagar todos os meus dados?' });
 const last = (page: Page) => page.getByRole('dialog', { name: 'Apagar tudo agora?' });

 test('a área de risco fica no fim do Perfil, discreta, e a primeira folha explica o que será apagado', async ({ page }) => {
  await prepare(page);
  const section = page.getByRole('region', { name: 'Seus dados' });
  await expect(section).toBeVisible();
  await expect(section.getByRole('button').last()).toHaveAccessibleName(/^Apagar todos os dados/);
  await expect(linha(page)).toContainText('Não dá para desfazer');
  await open(page);
  const d = first(page);
  await expect(d).toBeVisible();
  for (const t of ['treinos e registros', 'dieta e refeições', 'medidas', 'perfil', 'configurações']) await expect(d.getByText(t, { exact: true })).toBeVisible();
  await expect(d.getByText('O cache do app não é afetado', { exact: false })).toBeVisible();
  await expect(d.getByText('Não há como desfazer.', { exact: false })).toBeVisible();
  expect(await noHScroll(page)).toBe(true);
 });

 test('Baixar backup antes gera o arquivo e mantém os dados', async ({ page }) => {
  await prepare(page);
  await open(page);
  const pending = page.waitForEvent('download');
  await first(page).getByRole('button', { name: 'Baixar backup antes' }).click();
  expect((await pending).suggestedFilename()).toMatch(/^treino12-backup-.*\.json$/);
  await expect(first(page).getByText('Backup baixado.', { exact: false })).toBeVisible();
  expect((await stored(page)).settings.profile.name).toBe('Teste Sintético');
 });

 test('cancelar em qualquer etapa não apaga nada', async ({ page }) => {
  await prepare(page);
  await open(page);
  await first(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(first(page)).toHaveCount(0);
  await open(page);
  await first(page).getByRole('button', { name: 'Continuar' }).click();
  await expect(last(page)).toBeVisible();
  await expect(last(page).getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(last(page)).toHaveCount(0);
  await expect(linha(page)).toBeFocused();
  const s = await stored(page);
  expect(s.settings.profile.name).toBe('Teste Sintético');
 });

 test('confirmar apaga tudo e volta ao estado de primeira abertura', async ({ page }) => {
  await prepare(page);
  const before = await stored(page);
  await open(page);
  await first(page).getByRole('button', { name: 'Continuar' }).click();
  // O app recarrega. T5.6: sem plano, as Boas-vindas já aparecem antes da recarga; espera a página nova para ler o banco.
  await Promise.all([page.waitForEvent('load'), last(page).getByRole('button', { name: 'Apagar tudo' }).click()]);
  await expect(welcome(page)).toBeVisible();
  const after = await stored(page);
  expect(after.settings.profile ?? null).toBeNull();
  expect(after.settings.startConfirmed).toBe(false);
  expect(after.revision).toBeGreaterThan(before.revision);
  expect(await page.evaluate(() => sessionStorage.getItem('treino12:cursor:x:y'))).toBeNull();
  // T5.6 (o erro desta rodada): depois de apagar, na mesma aba, o app não cai no Início nem no Perfil com o plano de
  // exemplo. As Boas-vindas voltam em qualquer rota; "Eu mesmo monto" sai delas para as Divisões prontas.
  for (const rota of ['#inicio', '#perfil']) {
   await page.goto(rota); await page.reload();
   await expect(welcome(page), rota).toBeVisible();
   await semPlanoDeExemplo(page);
  }
  await welcome(page).getByRole('button', { name: /^Eu mesmo monto/ }).click();
  await expect(welcome(page)).toHaveCount(0);
  await expect(page).toHaveURL(/#treino\/divisoes$/);
 });
});
