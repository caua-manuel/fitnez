// T5 do redesenho v2 (docs/redesenho-v2/T5-evolucao-perfil.md): Evolução, Evolução do Frango, Recordes e Perfil (html/r4)
// com os testes pedidos na R4 (docs/redesenho/R4-evolucao-perfil.md, "Testes"). Dados do desenho: tests/fixtures/desenho/t5.ts
// (quinta, 18/12/2025: Frango focado na semana 3, 4 de 5 atividades na semana, 3 recordes novos no mês).
import { expect, test, type Page } from '@playwright/test';
import { DATA_T5, backupT5 } from '../fixtures/desenho/t5';
import { pa, pergunta } from './acoes-primeiro-acesso';
import { abrirImportacao } from './support/importacao';

test.use({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });

async function semear(page: Page) {
 await page.clock.install({ time: DATA_T5 });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 't5.json', mimeType: 'application/json', buffer: Buffer.from(backupT5()) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
}

const cartaoPeso = (page: Page) => page.getByRole('region', { name: 'Peso' });
const grafico = (page: Page) => cartaoPeso(page).getByRole('img');

test('1. Evolução: registrar peso e ver o gráfico mudar', async ({ page }) => {
 await semear(page);
 await page.goto('#evolucao');
 await expect(page.getByRole('heading', { level: 1, name: 'Evolução', exact: true })).toBeVisible();
 await expect(cartaoPeso(page)).toContainText('70,0 kg');
 await expect(cartaoPeso(page)).toContainText('−1,2 kg em 30 dias');
 await expect(grafico(page)).toHaveAttribute('aria-label', 'Peso de 71,2 kg para 70,0 kg no mês');
 await expect(cartaoPeso(page)).toContainText('18 nov');
 await page.getByRole('button', { name: 'Registrar peso e medidas' }).click();
 const folha = page.getByRole('dialog', { name: 'Registrar medidas' });
 await folha.getByLabel(/^Peso/).fill('69,5');
 await folha.getByRole('button', { name: 'Salvar medidas' }).click();
 await expect(page.getByText(/Medidas de hoje salvas neste aparelho/).first()).toBeVisible();
 await expect(folha).toHaveCount(0);
 await expect(cartaoPeso(page)).toContainText('69,5 kg');
 await expect(cartaoPeso(page)).toContainText('−1,7 kg em 30 dias');
 await expect(grafico(page)).toHaveAttribute('aria-label', 'Peso de 71,2 kg para 69,5 kg no mês');
 // Os outros cartões do desenho: Frango, séries por grupo (textos de weeklySets) e recordes.
 // T5.1 d: com 3 semanas cumpridas a semana mostrada é a 4 (a contagem começa em 1); o estágio não muda.
 await expect(page.getByRole('link', { name: /Frango focado · 5 semanas alcançadas/ })).toContainText('Frango forte em 1 semana · 5 de 12 nas últimas semanas');
 const series = page.getByRole('region', { name: 'Séries por grupo · semana' });
 await expect(series.getByRole('listitem')).toHaveCount(5);
 await expect(series.getByRole('listitem').first()).toContainText('Peito');
 await expect(series.getByRole('listitem').first()).toContainText('10 na faixa');
 await expect(series).toContainText('Não é regra: dor, cansaço e sono também contam.');
});

test('2. Evolução: trocar o período muda o gráfico e os recordes', async ({ page }) => {
 await semear(page);
 await page.goto('#evolucao');
 const periodo = page.getByRole('group', { name: 'Período' });
 await expect(periodo.getByRole('button', { name: 'Mês' })).toHaveAttribute('aria-pressed', 'true');
 await expect(page.getByRole('link', { name: /Recordes/ })).toContainText('3 novos este mês · Leg press 140 kg');
 await periodo.getByRole('button', { name: 'Semana' }).click();
 await expect(periodo.getByRole('button', { name: 'Semana' })).toHaveAttribute('aria-pressed', 'true');
 await expect(periodo.getByRole('button', { name: 'Mês' })).toHaveAttribute('aria-pressed', 'false');
 await expect(cartaoPeso(page)).toContainText('−0,5 kg em 7 dias');
 await expect(grafico(page)).toHaveAttribute('aria-label', 'Peso de 70,5 kg para 70,0 kg na semana');
 await expect(cartaoPeso(page)).toContainText('11 dez');
 await expect(page.getByRole('link', { name: /Recordes/ })).toContainText('1 novo esta semana · Leg press 140 kg');
 await periodo.getByRole('button', { name: '3 meses' }).click();
 await expect(cartaoPeso(page)).toContainText('−2,4 kg em 90 dias');
 await expect(page.getByRole('link', { name: /Recordes/ })).toContainText('5 novos em 3 meses');
 // O peso atual não depende do período.
 await expect(cartaoPeso(page)).toContainText('70,0 kg');
});

test('3. Evolução do Frango: estágio, a semana e a trilha', async ({ page }) => {
 await semear(page);
 await page.goto('#evolucao');
 await page.getByRole('link', { name: /Frango focado · 5 semanas alcançadas/ }).click();
 await expect(page).toHaveURL(/#evolucao\/frango$/);
 await expect(page.getByRole('heading', { level: 1, name: '5 semanas alcançadas', exact: true })).toBeVisible();
 await expect(page.getByText('Uma semana conta quando você chega a 5 atividades.')).toBeVisible();
 for (const [n, t] of [['4 de 5', 'nesta semana'], ['5 de 12', 'últimas 12 semanas']]) {
  await expect(page.getByRole('definition').filter({ hasText: new RegExp(`^${n}$`) }).first()).toBeVisible();
  await expect(page.getByRole('term').filter({ hasText: t })).toBeVisible();
 }
 const trilha = page.getByRole('list', { name: 'Estágios do Frango' }).getByRole('listitem');
 await expect(trilha).toHaveCount(4);
 await expect(trilha.nth(0)).toContainText('Conquistado');
 await expect(trilha.nth(1)).toHaveAttribute('aria-current', 'step');
 await expect(trilha.nth(1)).toContainText('Frango focado');
 await expect(trilha.nth(1)).toContainText('Você está aqui');
 await expect(trilha.nth(2)).toContainText(/Libera com \d+ semanas/);
 await expect(trilha.nth(2)).toContainText('Libera com 6 semanas');
 await expect(trilha.nth(3)).toContainText('Libera com 12 semanas');
 // Pose em silhueta (opacidade) só nos estágios bloqueados.
 await expect(trilha.nth(2).getByRole('img')).toHaveCSS('opacity', '0.35');
 await expect(trilha.nth(1).getByRole('img')).toHaveCSS('opacity', '1');
 await expect(page.getByText('Semana fraca não tira nada: o Frango nunca volta de estágio.')).toBeVisible();
 // Sem barra de abas (html/r4/02); Voltar leva à Evolução.
 await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toHaveCount(0);
 await page.getByRole('link', { name: 'Voltar' }).click();
 await expect(page.getByRole('heading', { level: 1, name: 'Evolução', exact: true })).toBeVisible();
});

test('4. Recordes lista o recorde de hoje, os deste mês com "Novo" e a nota do 1RM', async ({ page }) => {
 await semear(page);
 await page.goto('#evolucao');
 await page.getByRole('link', { name: /Recordes/ }).click();
 await expect(page).toHaveURL(/#evolucao\/recordes$/);
 await expect(page.getByRole('heading', { level: 1, name: 'Recordes', exact: true })).toBeVisible();
 await expect(page.getByText('3 novos', { exact: true })).toBeVisible();
 await expect(page.getByText('recordes de carga este mês', { exact: true })).toBeVisible();
 const itens = page.getByRole('list', { name: 'Recordes de carga' }).getByRole('listitem');
 await expect(itens).toHaveCount(5);
 await expect(itens.nth(0)).toContainText('Leg press');
 await expect(itens.nth(0)).toContainText('Novo');
 await expect(itens.nth(0)).toContainText('hoje · 10 repetições');
 await expect(itens.nth(0)).toContainText('140 kg');
 await expect(itens.nth(0)).toContainText('+10 kg');
 await expect(itens.nth(2)).toContainText('+2,5 kg');
 await expect(itens.nth(3)).toContainText('há 3 semanas · 10 repetições');
 await expect(itens.nth(3)).not.toContainText('Novo');
 await expect(page.getByText(/O 1RM estimado é uma conta aproximada/)).toBeVisible();
});

test('5. Perfil: troca o tema, faz backup e abre "Refazer meu plano"', async ({ page }) => {
 await semear(page);
 await page.goto('#perfil');
 await page.reload();
 await expect(page.getByRole('heading', { level: 1, name: 'Perfil', exact: true })).toBeVisible();
 const cabeca = page.getByRole('link', { name: /Cauã/ });
 await expect(cabeca).toContainText('Frango focado · 5 semanas alcançadas');
 await expect(cabeca).toContainText('4 de 5 nesta semana');
 await expect(cabeca).toHaveAttribute('href', '#evolucao/frango');
 // Tema
 const tema = page.getByRole('group', { name: 'Tema' });
 await tema.getByRole('button', { name: 'Escuro' }).click();
 await expect(tema.getByRole('button', { name: 'Escuro' })).toHaveAttribute('aria-pressed', 'true');
 await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
 await tema.getByRole('button', { name: 'Claro' }).click();
 await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
 // Backup: baixar, conferir a data e confirmar.
 await page.getByRole('button', { name: /^Fazer backup/ }).click();
 const folha = page.getByRole('dialog', { name: 'Fazer backup' });
 const baixou = page.waitForEvent('download');
 await folha.getByRole('button', { name: 'Baixar backup', exact: true }).click();
 expect((await baixou).suggestedFilename()).toMatch(/\.json$/);
 await expect(page.getByText(/Arquivo de backup gerado/).first()).toBeVisible();
 await folha.getByRole('button', { name: 'Já guardei o backup' }).click();
 await expect(page.getByText(/Backup confirmado/).first()).toBeVisible();
 await folha.getByRole('button', { name: 'Fechar' }).click();
 await expect(page.getByRole('button', { name: /^Fazer backup/ })).toContainText('Último: hoje');
 // Planilhas: as três de antes.
 await page.getByRole('button', { name: 'Exportar planilha (CSV)' }).click();
 const csv = page.getByRole('dialog', { name: 'Exportar planilha (CSV)' });
 const planilha = page.waitForEvent('download');
 await csv.getByRole('button', { name: 'Exportar cargas' }).click();
 expect((await planilha).suggestedFilename()).toMatch(/\.csv$/);
 await expect(csv.getByRole('button', { name: 'Exportar medidas' })).toBeVisible();
 await expect(csv.getByRole('button', { name: 'Exportar dieta' })).toBeVisible();
 await csv.getByRole('button', { name: 'Fechar' }).click();
 // Plano: Eu mesmo monto leva às Divisões (T3); Refazer abre a pergunta 1 do primeiro acesso (T1).
 await expect(page.getByRole('link', { name: /Eu mesmo monto/ })).toHaveAttribute('href', '#treino/divisoes');
 await expect(page.getByText('Seus dados ficam só neste aparelho. Se você ligar os lembretes, o servidor guarda só o endereço de notificação, os horários, o último dia em que o app foi aberto e até que dia ficar em silêncio.')).toBeVisible();
 await page.getByRole('button', { name: /Refazer meu plano/ }).click();
 await pergunta(page, 1);
 await expect(pa(page).getByRole('heading', { level: 1 })).toBeVisible();
});

test('6. Perfil: cada item no grupo do assunto (Você, Plano, Seus dados); "Mais" fica com o resto', async ({ page }) => {
 await semear(page);
 await page.goto('#perfil');
 const mais = page.getByRole('region', { name: 'Mais' });
 await expect(page.getByRole('region', { name: 'Seus dados' }).getByRole('button', { name: /^Restaurar um backup/ })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Você' }).getByRole('button', { name: /^Editar perfil/ })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Plano' }).getByRole('button', { name: /^Meu plano/ })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Você' }).getByRole('link', { name: /^Metas de dieta/ })).toBeVisible();
 await expect(mais.getByRole('link', { name: /^Mais dados da Evolução/ })).toBeVisible();
 await expect(mais.getByRole('button', { name: /^Dados neste aparelho/ })).toBeVisible();
 await expect(mais).toContainText('Calorias, cargas e metas são estimativas e não substituem nutricionista, médico ou educador físico.');
 // Apagar todos os dados abre a confirmação de sempre, em duas etapas.
 await page.getByRole('button', { name: /^Apagar todos os dados/ }).click();
 const apagar = page.getByRole('dialog', { name: 'Apagar todos os meus dados?' });
 await expect(apagar.getByRole('button', { name: 'Baixar backup antes' })).toBeVisible();
 await apagar.getByRole('button', { name: 'Cancelar' }).click();
 await expect(apagar).toHaveCount(0);
});
