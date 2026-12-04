import { expect, type Page } from '@playwright/test';

export const descanso = (page: Page) => page.getByRole('timer');
export const minimizar = (page: Page) => page.getByRole('link', { name: 'Minimizar treino e voltar ao Início' });
export const retomar = (page: Page) => page.getByRole('link', { name: /^Voltar ao treino em andamento/ });
export const lista = (page: Page) => page.getByRole('button', { name: 'Ver lista do treino', exact: true });
export const concluir = (page: Page) => page.getByRole('button', { name: 'Concluir treino', exact: true });
export const serieMenu = (page: Page, n = 1) => page.getByRole('button', { name: `Opções da série ${n}`, exact: true });

export async function saltarDescanso(page: Page) {
 await page.getByRole('button', { name: 'Pular descanso', exact: true }).click();
}

export async function abrirExercicio(page: Page, n: number) {
 await lista(page).click();
 await page.getByRole('list', { name: 'Exercícios do treino' }).getByRole('listitem').nth(n - 1).getByRole('button').first().click();
}

export async function abrirOpcoes(page: Page) {
 await lista(page).click();
 await page.getByRole('button', { name: 'Mais opções do treino' }).click();
}

export async function pedirConclusao(page: Page) {
 await lista(page).click();
 await concluir(page).click();
}

export async function conferirPosicao(page: Page, n: number, total = 10) {
 await expect(page.getByRole('img', { name: `Exercício ${n} de ${total}` })).toBeVisible();
}
