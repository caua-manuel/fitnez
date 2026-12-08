import { test, expect, type Page } from '@playwright/test';
import { backupFile, importBackup } from './support/adr011';

// Opção de instalar o app ("Adicionar à tela de início"). Dados sintéticos.
// T2: as Boas-vindas v2 (html/r2/03) e o Início v2 (html/r2/01) não têm a opção de instalar (Funções sem lugar, RELATORIO-T2).
// Instalar continua no Perfil e no cartão do Treino concluído, com a mesma folha (T5.5: o passo "Instale o app primeiro" saiu).
// Cada teste mantém a verificação antiga (tamanho, folha do Safari, foco, standalone) onde a opção continua.
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const boasVindas = (page: Page) => page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
const opcaoAntiga = (page: Page) => page.getByRole('button', { name: 'Adicionar à tela de início' });
const botaoPerfil = (page: Page) => page.getByRole('button', { name: 'Instalar na tela inicial' });
// T5.5: o passo "Instale o app primeiro" saiu; continuar() só espera as Boas-vindas.
const continuar = async (page: Page) => { await expect(page.locator('[role=dialog] h1').first()).toBeVisible(); if (await page.getByRole('button', { name: 'Continuar no navegador' }).count()) await page.getByRole('button', { name: 'Continuar no navegador' }).click(); };
async function abrirPerfil(page: Page) {
 // T5.6: sem plano, as Boas-vindas ficam em qualquer rota e a cada abertura; o Perfil abre depois de haver plano
 // (aqui, um plano sintético restaurado pelo "Já tenho um backup" das Boas-vindas).
 if (await boasVindas(page).isVisible()) await importBackup(page, backupFile());
 await page.goto('#perfil'); await page.reload();
 await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeAttached();
 await page.getByRole('button', { name: /^Dados neste aparelho/ }).click();
}

test.use({ viewport: { width: 390, height: 844 } });

test('boas-vindas sem a opção de instalar; no Perfil ela é um botão de 48 px', async ({ page }) => {
 await page.goto('./');
 await expect(boasVindas(page)).toBeVisible();
 await expect(opcaoAntiga(page)).toHaveCount(0);
 await expect(boasVindas(page).getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await abrirPerfil(page);
 await expect(botaoPerfil(page)).toBeVisible();
 expect((await botaoPerfil(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test.describe('iPhone', () => {
 test.use({ userAgent: IPHONE });
 test('abre a folha com os passos do Safari; Escape fecha e devolve o foco', async ({ page }) => {
  await page.goto('./');
  await continuar(page);
  await expect(boasVindas(page)).toBeVisible();
  await expect(opcaoAntiga(page)).toHaveCount(0);
  await abrirPerfil(page);
  await botaoPerfil(page).click();
  const sheet = page.getByRole('dialog', { name: 'Instalar na tela inicial' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText('Compartilhar')).toBeVisible();
  await expect(sheet.getByText('Adicionar à Tela de Início')).toBeVisible();
  await expect(sheet.locator('.ia-steps li')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(botaoPerfil(page)).toBeFocused();
 });
});

test('não aparece quando o app já está instalado (standalone)', async ({ page }) => {
 await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); });
 await page.goto('./');
 await expect(boasVindas(page)).toBeVisible();
 await expect(opcaoAntiga(page)).toHaveCount(0);
 await abrirPerfil(page);
 await expect(botaoPerfil(page)).toHaveCount(0);
});

// Início v2. T5.6: sem plano, recarregar continua nas Boas-vindas; o Início abre depois de haver plano.
async function abrirInicio(page: Page) {
 await page.goto('./');
 await continuar(page);
 await expect(boasVindas(page)).toBeVisible();
 await page.reload();
 await expect(boasVindas(page)).toBeVisible();
 await importBackup(page, backupFile());
 await page.goto('#inicio');
 await expect(page.locator('main h1.ini-h1')).toBeVisible();
}

test('Início: sem botão de instalar; o Perfil oferece', async ({ page }) => {
 await abrirInicio(page);
 await expect(page.locator('.in-instalar')).toHaveCount(0);
 await expect(opcaoAntiga(page)).toHaveCount(0);
 await abrirPerfil(page);
 await expect(botaoPerfil(page)).toBeVisible();
 expect((await botaoPerfil(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test.describe('Início no iPhone', () => {
 test.use({ userAgent: IPHONE });
 test('a folha do Perfil tem os 3 passos do Safari', async ({ page }) => {
  await abrirInicio(page);
  await expect(page.locator('.in-instalar')).toHaveCount(0);
  await abrirPerfil(page);
  await botaoPerfil(page).click();
  const sheet = page.getByRole('dialog', { name: 'Instalar na tela inicial' });
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('.ia-steps li')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
 });
});

test('Início: some em standalone', async ({ page }) => {
 await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); });
 await abrirInicio(page);
 await expect(page.locator('.in-instalar')).toHaveCount(0);
 await abrirPerfil(page);
 await expect(botaoPerfil(page)).toHaveCount(0);
});
