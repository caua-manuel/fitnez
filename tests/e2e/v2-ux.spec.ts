// Revisão de uso da V2 (dezembro de 2026): o que atrapalhava no dia a dia. Dados e relógio do desenho da T2 e da T4.
import { expect, test, type Page } from '@playwright/test';
import { DATA_QUINTA, backupT2 } from '../fixtures/desenho/t2';
import { DATA_DIETA, backupT4 } from '../fixtures/desenho/t4';
import { abrirImportacao } from './support/importacao';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

async function semear(page: Page, backup = backupT2('quinta'), quando = DATA_QUINTA) {
 await page.clock.install({ time: quando });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'ux.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
}
/** Primeiro acesso sem montar plano: só a semana. */
async function semPlano(page: Page) {
 await page.clock.install({ time: DATA_QUINTA });
 await page.goto('./');
 for (const n of [/^Começar/, /^Academia$/, /^Continuar$/, /^4 vezes por semana$/]) await page.getByRole('button', { name: n }).click();
 await expect(page.getByRole('region', { name: 'Sua semana' })).toBeVisible();
}
const aba = (page: Page, nome: string) => page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: nome, exact: true });

test('título focado pelo app não ganha contorno; botão alcançado pelo teclado continua com ele', async ({ page }) => {
 await semear(page);
 for (const r of ['#inicio', '#treino', '#dieta', '#evolucao', '#perfil']) {
  await page.goto(r); await page.reload();
  const h1 = page.locator('main h1');
  await expect(h1).toBeFocused();
  await expect(h1).toHaveCSS('outline-style', 'none');
 }
 await page.keyboard.press('Tab');
 await expect(page.locator(':focus')).toHaveCSS('outline-style', 'solid');
});

test('tela curta não rola à toa e "Salvo neste aparelho" não empurra a página', async ({ page }) => {
 await semPlano(page);
 await aba(page, 'Dieta').click();
 await expect(page.getByRole('heading', { level: 1, name: 'Dieta' })).toBeVisible();
 const sobra = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
 await expect.poll(sobra).toBeLessThanOrEqual(0);
 await aba(page, 'Início').click();
 await expect(page.locator('main .save-status')).toHaveCount(0, { timeout: 10_000 });
 const antes = await page.evaluate(() => document.documentElement.scrollHeight);
 await page.getByRole('region', { name: 'Amanhã' }).getByRole('button').first().click();
 await expect(page.locator('main .save-status')).toBeVisible();
 expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(antes);
});

test('sem plano: nem semana 1 de 12, nem compartilhar plano, nem semana de treinos vazia', async ({ page }) => {
 await semPlano(page);
 await aba(page, 'Perfil').click();
 await expect(page.getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await expect(page.getByText(/de 12/)).toHaveCount(0);
 await expect(page.getByRole('link', { name: /^Compartilhar plano/ })).toHaveCount(0);
 await expect(page.getByRole('link', { name: /^Metas de dieta/ })).toHaveCount(0);
 await aba(page, 'Treino').click();
 await expect(page.getByRole('button', { name: 'Montar meu plano' })).toBeVisible();
 await expect(page.getByText(/Sua semana ·/)).toHaveCount(0);
});

test('Perfil: o que é da pessoa e do plano fica junto, e backup aparece uma vez', async ({ page }) => {
 await semear(page);
 await page.goto('#perfil');
 const voce = page.getByRole('region', { name: 'Você' }), plano = page.getByRole('region', { name: 'Plano' }), dados = page.getByRole('region', { name: 'Seus dados' });
 await expect(voce.getByRole('button', { name: /^Editar perfil/ })).toBeVisible();
 await expect(voce.getByRole('link', { name: /^Metas de dieta/ })).toBeVisible();
 await expect(plano.getByRole('button', { name: /^Meu plano/ })).toBeVisible();
 await expect(dados.getByRole('button', { name: /^Fazer backup/ })).toBeVisible();
 await expect(dados.getByRole('button', { name: /^Restaurar um backup/ })).toBeVisible();
 await expect(page.getByRole('button', { name: /^Backup e restauração/ })).toHaveCount(0);
});

test('Início: de dia a próxima refeição vem antes de "Amanhã"; com o dia respondido, "Amanhã" vem primeiro', async ({ page }) => {
 await semear(page);
 await page.goto('#inicio');
 const ordem = () => page.locator('main section[aria-label]').evaluateAll(l => l.map(e => e.getAttribute('aria-label')!).filter(n => n === 'Amanhã' || n.startsWith('Próxima refeição')).map(n => n.split(':')[0]));
 await expect.poll(ordem).toEqual(['Próxima refeição', 'Amanhã']);
 await page.getByRole('button', { name: 'Hoje não', exact: true }).click();
 await expect.poll(ordem).toEqual(['Amanhã', 'Próxima refeição']);
});

test('Início: "Trocar" não repete a sugestão', async ({ page }) => {
 await semear(page);
 await page.goto('#inicio');
 const sugerido = (await page.locator('.ini-hoje-nome').first().textContent())!;
 await page.getByRole('button', { name: 'Trocar', exact: true }).click();
 const folha = page.getByRole('dialog', { name: 'Treinar hoje' });
 await expect(folha.getByRole('link', { name: /^Treino livre/ })).toBeVisible();
 await expect(folha.getByRole('link', { name: new RegExp(`^${sugerido}`) })).toHaveCount(0);
 await expect(folha.getByText(/· (ontem|há \d|(segunda|terça|quarta|quinta|sexta) passada|(sábado|domingo) passado)/).first()).toBeVisible();
});

test('Dieta: "Registrar" mostra os pratos e um toque registra', async ({ page }) => {
 await semear(page, backupT4(), DATA_DIETA);
 await page.goto('#dieta');
 await expect(page.getByText('ainda não escolhida')).toHaveCount(0);
 await page.getByRole('button', { name: 'Registrar jantar' }).click();
 const folha = page.getByRole('dialog', { name: 'O que você comeu no jantar?' });
 await folha.getByRole('button', { name: 'Omelete' }).click();
 await expect(folha).toHaveCount(0);
 await expect(page.getByRole('img', { name: 'Jantar: registrada' })).toBeVisible();
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(page.getByRole('button', { name: 'Registrar jantar' })).toBeVisible();
});

test('Fim do dia não diz o que falta', async ({ page }) => {
 await semear(page, backupT4(), DATA_DIETA);
 await page.goto('#dieta/fim-do-dia');
 await expect(page.getByRole('heading', { level: 1, name: 'O que você comeu hoje?' })).toBeVisible();
 await expect(page.locator('main')).not.toContainText(/Falta/);
});
