import { expect, type Page } from '@playwright/test';

/**
 * Deixa à vista o campo de importar backup (#backup-file), pelo caminho real do app. T5.6: no app vazio, sem plano, o app
 * fica nas Boas-vindas em qualquer rota, e a restauração é pelo "Já tenho um backup" de lá (mesmo campo, mesma prévia e o
 * mesmo "Confirmar importação"). Com dados, é pelo Perfil, como antes. Chame depois de abrir #perfil.
 */
export async function abrirImportacao(page: Page) {
 const boasVindas = page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
 const perfil = page.getByText('Salvo neste aparelho', { exact: true });
 await expect(boasVindas.or(perfil).first()).toBeVisible();
 if (await boasVindas.isVisible()) {
  await boasVindas.getByRole('button', { name: 'Já tenho um backup' }).click();
  await expect(page.getByRole('dialog', { name: 'Restaurar um backup' })).toBeVisible();
  return;
 }
 const cabeca = page.locator('#backup-cabeca');
 if (await cabeca.getAttribute('aria-expanded') !== 'true') await cabeca.click(); // a seção de backup do Perfil começa recolhida
}
