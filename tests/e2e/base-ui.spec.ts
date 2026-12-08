import { test, expect, type Page } from '@playwright/test';
import { dayPlus, simulateUsageDays } from './support/adr011';
import { abrirImportacao } from './support/importacao';

const synthetic = { v: 2, start: '2026-01-05', log: { '2026-11-17': { orfao: [{ kg: '22,5', reps: '08', done: true }] } }, meas: {}, custom: { qa: 'SINTÉTICO' } };
// T5.6: no app vazio, sem plano, a importação é pelo "Já tenho um backup" das Boas-vindas (abrirImportacao escolhe o caminho).
async function open(page: Page, hash = 'perfil') {
  await page.goto(`#${hash}`); await page.waitForLoadState('networkidle');
  await abrirImportacao(page);
}

test('aviso de importação some ao navegar e não vaza para outras telas', async ({ page }) => {
  await open(page);
  await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(synthetic)) });
  await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  const notice = page.getByText('Backup importado.', { exact: false });
  await expect(notice).toBeVisible();
  await expect(page.getByRole('button', { name: 'Dispensar aviso' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Treino', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Treino', level: 1 })).toBeFocused();
  await expect(notice).toHaveCount(0);
});

test('aviso de importação pode ser dispensado', async ({ page }) => {
  await open(page);
  await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(synthetic)) });
  await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Dispensar aviso' }).click();
  await expect(page.getByText('Backup importado.', { exact: false })).toHaveCount(0);
});

test('sino abre a folha Avisos (diálogo modal, fundo inerte, Escape devolve o foco)', async ({ page }) => {
  // T2: o Início v2 (html/r2/01) não tem o cabeçalho com o sino (a atualização virou a faixa do Início);
  // o sino continua no cabeçalho das telas antigas. T5: o Perfil virou v2 (html/r4/04, sem sino). T5.1: "Mais dados da
  // Evolução" também ganhou a moldura v2; o cabeçalho antigo fica só em Compartilhar plano. Abrir direto ali não abre
  // as Boas-vindas. T5.6: sem plano, todas as rotas ficam nas Boas-vindas; antes, restaura um backup (com plano).
  await open(page);
  await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(synthetic)) });
  await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
  await page.goto('#perfil/compartilhar');
  const bell = page.getByRole('button', { name: /^Avisos/ });
  await expect(bell).toBeVisible();
  await expect(page.locator('.bell-dot')).toHaveCount(0);
  await bell.focus(); await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Avisos' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(dialog.getByText('Nenhum aviso no momento.')).toBeVisible();
  await expect(page.locator('#root')).toHaveAttribute('inert', '');
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');
  // foco preso: Tab repetido nunca sai do diálogo
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true); }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
  await expect(bell).toBeFocused();
});

// ADR 011, 1.2: o backup fica pendente depois de 7 dias de USO (dias com gravação), não de calendário.
test('com dados do usuário e backup pendente, o sino mostra ponto e o aviso real', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00'));
  await open(page);
  await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(synthetic)) });
  await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
  await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
  // Com dados, mas sem 7 dias de uso: ainda sem ponto. No 6º dia de uso, também não; no 7º, sim.
  // T5.1: o sino fica no cabeçalho antigo, que continua só em Compartilhar plano (o Perfil v2 e "Mais dados da
  // Evolução" não têm sino).
  await page.goto('#perfil/compartilhar');
  await expect(page.getByRole('button', { name: /^Avisos/ })).toBeVisible();
  await expect(page.locator('.bell-dot')).toHaveCount(0);
  // Os dias de uso são simulados trocando o tema no Perfil; o sino é conferido de volta em Compartilhar plano.
  await page.goto('#perfil');
  const last = await simulateUsageDays(page, '2026-11-20', 6);
  await page.goto('#perfil/compartilhar'); await page.reload(); await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeVisible();
  await expect(page.locator('.bell-dot')).toHaveCount(0);
  await page.goto('#perfil');
  await simulateUsageDays(page, dayPlus(last, 1), 1);
  await page.goto('#perfil/compartilhar'); await page.reload(); await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeVisible();
  await expect(page.locator('.bell-dot')).toHaveCount(1);
  await page.getByRole('button', { name: /^Avisos/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Avisos' });
  await expect(dialog.getByText('Seu backup semanal está pendente.')).toBeVisible();
  await dialog.getByRole('link', { name: 'Fazer backup' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/#perfil$/);
  // No Perfil v2 o lembrete de backup aparece no topo e a linha "Fazer backup" fica em "Seus dados".
  await expect(page.getByRole('heading', { name: 'Guarde uma cópia dos seus dados' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Seus dados' }).getByRole('button', { name: /^Fazer backup/ })).toBeVisible();
});
