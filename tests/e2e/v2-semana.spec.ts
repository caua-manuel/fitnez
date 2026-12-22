// V2 da semana (issues #22 em diante). Relógio e dados do desenho da T2: quinta, 4/12/2025, com segunda e terça feitas.
import { expect, test, type Page } from '@playwright/test';
import { DATA_QUINTA, backupT2 } from '../fixtures/desenho/t2';
import { readDb } from './support/adr011';
import { abrirImportacao } from './support/importacao';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

async function semear(page: Page, backup = backupT2('quinta'), quando = DATA_QUINTA) {
 await page.clock.install({ time: quando });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'v2.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
 await page.goto('#inicio');
 await expect(semana(page)).toBeVisible();
}
const semana = (page: Page) => page.getByRole('region', { name: 'Sua semana' });
const outra = (page: Page) => page.getByRole('region', { name: 'Fiz outra coisa' });
const dia = async (page: Page, d: string) => (await readDb(page)).history.days[d];

test('#23: jiu-jitsu de hoje, fora da agenda, em 1 toque; desfazer e desmarcar', async ({ page }) => {
 await semear(page);
 const antes = await dia(page, '2025-12-04');
 const jiu = outra(page).getByRole('button', { name: 'Jiu-jitsu' });
 await jiu.click();
 await expect(semana(page)).toContainText('3 de 5');
 await expect(jiu).toHaveAttribute('aria-pressed', 'true');
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(semana(page)).toContainText('2 de 5');
 await expect.poll(() => dia(page, '2025-12-04')).toEqual(antes);
 await jiu.click();
 await jiu.click();
 await expect(semana(page)).toContainText('2 de 5');
 await expect(page.locator('.ui-toast')).toContainText('Hoje: Jiu-jitsu desmarcado');
});

test('#23: ontem em 2 toques, esporte ou treino, sem alterar hoje', async ({ page }) => {
 await semear(page);
 const hoje = await dia(page, '2025-12-04');
 await outra(page).getByRole('button', { name: 'Ontem…' }).click();
 const folha = page.getByRole('dialog', { name: 'O que você fez ontem?' });
 await folha.getByRole('button', { name: 'Vôlei' }).click();
 await expect(semana(page)).toContainText('3 de 5');
 await expect(semana(page).getByRole('listitem').nth(2)).toContainText('Quarta: Vôlei');
 await outra(page).getByRole('button', { name: 'Ontem…' }).click();
 await folha.getByRole('button', { name: 'Superior A' }).click();
 // Vôlei e treino no mesmo dia: continua 1 para a meta, com os dois guardados.
 await expect(semana(page)).toContainText('3 de 5');
 await expect(semana(page).getByRole('listitem').nth(2)).toContainText('Quarta: Academia e Vôlei');
 const ontem = await dia(page, '2025-12-03');
 expect(ontem.workouts.SA).toMatchObject({ status: 'done', sets: 0, volume: 0 });
 expect(ontem.log).toBeUndefined();
 expect(await dia(page, '2025-12-04')).toEqual(hoje);
 // O treino já feito ontem não pode ser marcado de novo.
 await outra(page).getByRole('button', { name: 'Ontem…' }).click();
 await expect(folha.getByRole('button', { name: /Superior A/ })).toBeDisabled();
});

test('#23: o esporte do cartão do dia não se repete; botões com 48 px', async ({ page }) => {
 const arquivo = JSON.parse(backupT2('quinta'));
 arquivo.state.settings.sched[3] = { k: 'bjj', gi: true };
 arquivo.state.settings.sched[5] = { k: 'esporte', label: 'Corrida' };
 await semear(page, JSON.stringify(arquivo));
 await expect(outra(page).getByRole('button')).toHaveText(['Vôlei', 'Corrida', 'Ontem…']);
 for (const b of await outra(page).getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
});
