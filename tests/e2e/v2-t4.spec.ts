// T4 do redesenho v2 (docs/redesenho-v2/T4-dieta.md): as 5 telas da Dieta (html/r3) com os testes pedidos na R3
// (docs/redesenho/R3-dieta.md, "Testes"). Dados do desenho: tests/fixtures/desenho/t4.ts (quinta, 4/12/2025, dia de treino).
import { expect, test, type Page } from '@playwright/test';
import { DATA_DIETA, DATA_FIM_DO_DIA, backupT4 } from '../fixtures/desenho/t4';
import { abrirImportacao } from './support/importacao';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

async function semear(page: Page, quando: Date, opcoes: Parameters<typeof backupT4>[0] = {}) {
 await page.clock.install({ time: quando });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 't4.json', mimeType: 'application/json', buffer: Buffer.from(backupT4(opcoes)) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
}

const anel = (page: Page) => page.getByRole('img', { name: /de 2\.300 calorias$/ });
const refeicoes = (page: Page) => page.getByRole('list', { name: 'Refeições' });

test('1. Dieta do dia: números do desenho, o dia na linha "Hoje · dia de treino" e o ponto de exemplo só sem metas próprias', async ({ page }) => {
 await semear(page, DATA_DIETA);
 await page.goto('#dieta');
 await expect(page.getByRole('heading', { level: 1, name: 'Dieta', exact: true })).toBeVisible();
 await expect(anel(page)).toHaveAttribute('aria-label', '1.180 de 2.300 calorias');
 await expect(page.getByRole('group', { name: 'Dia da dieta' })).toContainText('Hoje · dia de treino');
 await expect(page.getByRole('button', { name: 'Próximo dia' })).toBeDisabled();
 await expect(page.getByRole('region', { name: 'Água' })).toContainText('1,5 de 2,5 L');
 await expect(refeicoes(page).getByRole('listitem')).toHaveCount(4);
 await expect(refeicoes(page)).toContainText('Iogurte com aveia ou sanduíche');
 await expect(refeicoes(page)).toContainText('2 opções · cerca de 350 kcal');
 await expect(refeicoes(page)).toContainText('3 opções · cerca de 650 kcal');
 await expect(page.getByRole('img', { name: 'Café da manhã: registrada' })).toBeVisible();
 // Sem a caixa "Meta de exemplo": as metas são do usuário, então o link Metas não tem ponto.
 await expect(page.getByText('meta de exemplo')).toHaveCount(0);
 await expect(page.getByText('Copos de 500 ml')).toHaveCount(0);
 // Dia anterior pelas setas: quarta é descanso; o próximo dia volta para hoje.
 await page.getByRole('button', { name: 'Dia anterior' }).click();
 await expect(page).toHaveURL(/#dieta\?dia=2025-12-03$/);
 await expect(page.getByRole('group', { name: 'Dia da dieta' })).toContainText('Ontem · dia de descanso');
 await page.getByRole('button', { name: 'Próximo dia' }).click();
 await expect(page).toHaveURL(/#dieta$/);
});

test('2. escolher a opção B do lanche e registrar', async ({ page }) => {
 await semear(page, DATA_DIETA);
 await page.goto('#dieta');
 await refeicoes(page).getByRole('link', { name: /Lanche · 16h/ }).click();
 await expect(page).toHaveURL(/#dieta\/lanche$/);
 await expect(page.getByRole('heading', { level: 1, name: 'Lanche', exact: true })).toBeVisible();
 const b = page.getByRole('radio', { name: /Sanduíche/ });
 await b.click();
 await expect(b).toHaveAttribute('aria-checked', 'true');
 await expect(page.getByRole('radio', { name: /Iogurte com aveia/ })).toHaveAttribute('aria-checked', 'false');
 await expect(page.getByRole('list', { name: 'Alimentos de Sanduíche' })).toBeVisible();
 await page.getByRole('button', { name: 'Comi esta opção' }).click();
 // Registrar volta para a Dieta do dia, com Desfazer.
 await expect(page).toHaveURL(/#dieta$/);
 await expect(page.getByText('Lanche: registrado', { exact: true }).first()).toBeVisible();
 await expect(page.getByRole('img', { name: 'Lanche: registrada' })).toBeVisible();
 await expect(anel(page)).toHaveAttribute('aria-label', '1.540 de 2.300 calorias');
 await expect(refeicoes(page)).toContainText('360 kcal · 26 g proteína');
});

test('3. "Registrar" sem opção escolhida mostra os pratos, e a refeição abre dali; "Comi fora" registra na hora e aceita nome e calorias depois', async ({ page }) => {
 await semear(page, DATA_DIETA);
 await page.goto('#dieta');
 await page.getByRole('button', { name: 'Registrar jantar' }).click();
 await page.getByRole('dialog').getByRole('link', { name: 'Ver as porções' }).click();
 await expect(page).toHaveURL(/#dieta\/jantar$/);
 await expect(page.getByRole('button', { name: 'Comi esta opção' })).toHaveAttribute('aria-disabled', 'true');
 await page.getByRole('button', { name: 'Comi fora' }).click();
 await expect(page.getByText('Registrado: Comi fora · sem estimativa.')).toBeVisible();
 await page.getByRole('button', { name: 'Dizer o que foi' }).click();
 const folha = page.getByRole('dialog');
 await folha.getByLabel('O que foi').fill('Pizza');
 await folha.getByLabel(/Calorias/).fill('800');
 await folha.getByRole('button', { name: 'Salvar' }).click();
 await expect(page).toHaveURL(/#dieta$/);
 await expect(page.getByRole('img', { name: 'Jantar: registrada' })).toBeVisible();
 await expect(refeicoes(page)).toContainText('Pizza');
 await expect(anel(page)).toHaveAttribute('aria-label', '1.980 de 2.300 calorias');
});

test('4. trocar um alimento numa opção editada pede confirmação; Cancelar não troca', async ({ page }) => {
 await semear(page, DATA_DIETA, { editada: true });
 await page.goto('#dieta/lanche');
 await page.getByRole('radio', { name: /Iogurte com aveia/ }).click();
 const itens = page.getByRole('list', { name: 'Alimentos de Iogurte com aveia' });
 await expect(itens).toContainText('Aveia em flocos · 40 g');
 const trocar = itens.getByRole('button', { name: 'Trocar este alimento: Iogurte natural · 170 g' });
 await trocar.click();
 const aviso = page.getByRole('dialog', { name: 'Trocar alimento?' });
 await expect(aviso).toContainText('Trocar vai refazer a lista desta opção e descartar a sua edição. Você pode desfazer logo depois.');
 await aviso.getByRole('button', { name: 'Cancelar' }).click();
 await expect(aviso).toBeHidden();
 await expect(itens).toContainText('Iogurte natural · 170 g');
 await trocar.click();
 await page.getByRole('dialog', { name: 'Trocar alimento?' }).getByRole('button', { name: 'Trocar mesmo' }).click();
 await expect(page.getByText('Alimento trocado', { exact: true }).first()).toBeVisible();
 await expect(page.getByText('Iogurte natural · 170 g')).toHaveCount(0);
});

test('5. Editar opção: salva com Desfazer e volta; Gerenciar opções abre a opção escolhida', async ({ page }) => {
 await semear(page, DATA_DIETA);
 await page.goto('#dieta/lanche');
 await page.getByRole('radio', { name: /Sanduíche/ }).click();
 await page.getByRole('link', { name: 'Gerenciar opções' }).click();
 await expect(page).toHaveURL(/#dieta\/lanche\/gerenciar\?opcao=B$/);
 await expect(page.getByRole('heading', { level: 1, name: 'Editar opção' })).toBeVisible();
 await expect(page.getByLabel('Nome')).toHaveValue('Sanduíche');
 await page.getByLabel('Nome').fill('Sanduíche natural');
 await page.getByLabel('Calorias (kcal)').fill('380');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page).toHaveURL(/#dieta\/lanche$/);
 await expect(page.getByRole('radio', { name: /Sanduíche natural/ })).toHaveAttribute('aria-checked', 'true');
 await expect(page.getByText('380 kcal · 26 g proteína', { exact: false })).toBeVisible();
});

test('6. editar as metas do dia de descanso: só o descanso muda, a partir de hoje', async ({ page }) => {
 await semear(page, DATA_DIETA);
 await page.goto('#dieta');
 await page.getByRole('link', { name: 'Metas', exact: true }).click();
 await expect(page).toHaveURL(/#dieta\/metas$/);
 const kcal = page.getByRole('region', { name: 'Calorias por dia' });
 await expect(kcal).toContainText('2.300');
 await page.getByRole('button', { name: 'Dia de descanso' }).click();
 await expect(page.getByRole('button', { name: 'Dia de descanso' })).toHaveAttribute('aria-pressed', 'true');
 await expect(kcal).toContainText('2.000');
 await kcal.getByRole('button', { name: 'Aumentar calorias' }).click();
 await kcal.getByRole('button', { name: 'Aumentar calorias' }).click();
 await expect(kcal).toContainText('2.100');
 await expect(page.getByText('As mudanças valem a partir de hoje. Os dias anteriores não mudam.')).toBeVisible();
 await page.getByRole('button', { name: 'Salvar metas' }).click();
 await expect(page).toHaveURL(/#dieta$/);
 // Hoje é treino: o anel continua com 2.300. Nas metas, o descanso ficou com 2.100 e o treino com 2.300.
 await expect(anel(page)).toHaveAttribute('aria-label', '1.180 de 2.300 calorias');
 await page.goto('#dieta/metas');
 await expect(kcal).toContainText('2.300');
 await page.getByRole('button', { name: 'Dia de descanso' }).click();
 await expect(kcal).toContainText('2.100');
});

test('7. água soma 500 ml por toque e o Desfazer volta', async ({ page }) => {
 await semear(page, DATA_DIETA);
 await page.goto('#dieta');
 const agua = page.getByRole('region', { name: 'Água' });
 await agua.getByRole('button', { name: '+ 500 ml' }).click();
 await expect(agua).toContainText('2 de 2,5 L');
 await agua.getByRole('button', { name: '+ 500 ml' }).click();
 await expect(agua).toContainText('2,5 de 2,5 L');
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(agua).toContainText('2 de 2,5 L');
});

test('8. Fim do dia registra o jantar com um toque', async ({ page }) => {
 await semear(page, DATA_FIM_DO_DIA, { copos: 4 });
 await page.goto('#dieta/fim-do-dia');
 await expect(page.getByRole('heading', { level: 1, name: 'O que você comeu hoje?' })).toBeVisible();
 await expect(page.getByText('Lembrete das 20h30')).toHaveCount(0); // issue #30: aparecia mesmo sem lembrete ligado
 const jantar = page.getByRole('region', { name: 'Jantar' });
 await jantar.getByRole('button', { name: 'Omelete' }).click();
 await expect(jantar.getByRole('button', { name: 'Omelete' })).toHaveAttribute('aria-pressed', 'true');
 await expect(page.getByRole('heading', { level: 1, name: 'O que você comeu hoje?' })).toBeVisible();
 await page.getByRole('region', { name: 'Água' }).getByRole('button', { name: '+ 500 ml' }).click();
 await expect(page.getByRole('region', { name: 'Água' })).toContainText('Meta de água batida');
 await page.getByRole('link', { name: 'Fechar o dia' }).click();
 await expect(page).toHaveURL(/#dieta$/);
 await expect(page.getByRole('img', { name: 'Jantar: registrada' })).toBeVisible();
 await expect(refeicoes(page)).toContainText('Omelete');
});

test('9. a rota abre pela notificação: o lembrete de comida, sem texto do dia, leva à Dieta (issue #32)', async ({ page, context }) => {
 await semear(page, DATA_FIM_DO_DIA);
 await page.goto('#inicio');
 await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
 await page.reload();
 await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
 const sw = context.serviceWorkers().find(item => item.url().endsWith('/sw.js'));
 expect(sw).toBeTruthy();
 // Mesmo jeito dos testes do push: injeta o "push" da dieta, guarda a notificação e simula o toque nela.
 const url = await sw!.evaluate(async () => {
  const scope = globalThis as unknown as EventTarget & { registration: ServiceWorkerRegistration };
  const original = scope.registration.showNotification;
  let shown: NotificationOptions | undefined;
  scope.registration.showNotification = async (_, options) => { shown = options; };
  try {
   let done: Promise<unknown> | undefined;
   const push = Object.assign(new Event('push'), { data: { text: () => 'dieta' }, waitUntil: (t: Promise<unknown>) => { done = t; } });
   scope.dispatchEvent(push);
   await done;
   const click = Object.assign(new Event('notificationclick'), { notification: { data: shown?.data, close: () => undefined }, waitUntil: (t: Promise<unknown>) => { done = t; } });
   scope.dispatchEvent(click);
   // Fora de um toque de verdade o navegador recusa o focus(); a navegação já aconteceu antes dele.
   await done?.catch(() => undefined);
   return (shown?.data as { url: string }).url;
  } finally {
   scope.registration.showNotification = original;
  }
 });
 expect(url).toMatch(/#dieta$/);
 await expect(page).toHaveURL(/#dieta$/);
 await expect(page.getByRole('heading', { level: 1, name: 'Dieta', exact: true })).toBeVisible();
});
