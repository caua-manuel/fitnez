// T3.1 do redesenho v2: as três correções da revisão do dono na T3.
// a) a meta de calorias do Plano pronto é a mesma do Início e da Dieta em cada dia de treino;
// b) os botões fixos de rodapé ficam na coluna do app (390, 768 e 1366 de largura);
// c) a "Sua semana" da aba Treino mostra as atividades fixas ("Jiu", "Vôlei") no lugar de "–".
import { mkdirSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { responderT3 } from '../fixtures/desenho/t3';

test.use({ locale: 'pt-BR' });

/** Domingo, 7 de dezembro de 2025: a data de início sugerida é a segunda seguinte (o caso do dono: domingo antes do início). */
const DOMINGO = new Date('2025-12-07T12:00:00');
const SHOTS = 'docs/handoffs/v2/t3.1';
const numero = (t: string | null) => Number((t ?? '').replace(/\D/g, ''));

async function planoPronto(page: Page) {
 await page.clock.install({ time: DOMINGO });
 await page.goto('./');
 await page.getByRole('button', { name: /^Montar meu plano/ }).click();
 await responderT3(page);
}

/** Meta do dia no Início ("Calorias: 0 de 2.000") e na Dieta (anel "0 de 2.000 quilocalorias"). */
async function metasDoDia(page: Page) {
 await page.goto('#inicio');
 // T5.9: espera o Início (e não o h1 da tela anterior) antes de contar o cartão.
 await expect(page.locator('.ini-pagina')).toBeVisible();
 await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
 // Dia de descanso (html/r2/02) não tem o cartão de calorias.
 const cartao = page.locator('.ini-calorias svg[role=img]');
 const inicio = await cartao.count() ? numero((await cartao.getAttribute('aria-label'))!.split(' de ')[1]) : null;
 await page.goto('#dieta');
 await expect(page.getByRole('heading', { level: 1, name: 'Dieta', exact: true })).toBeVisible();
 // T4: a meta da Dieta é lida no anel ("0 de 2.200 calorias").
 const dieta = numero((await page.getByRole('img', { name: / calorias$/ }).getAttribute('aria-label'))!.split(' de ')[1]);
 return { inicio, dieta };
}

test('a) calorias: o número do Plano pronto (um só) é a meta do dia de academia no Início e na Dieta', async ({ page }) => {
 test.setTimeout(150_000);
 await page.setViewportSize({ width: 390, height: 844 });
 await planoPronto(page);
 const cartao = page.locator('.pa-meta').filter({ hasText: 'Calorias por dia' });
 // T5.1 (resposta 3 do dono): um número só, nunca faixa, e a linha "Varia por dia: veja em Metas".
 await expect(cartao.locator('.pa-meta-r').nth(1)).toHaveText('Varia por dia: veja em Metas');
 const texto = (await cartao.locator('.pa-meta-v').textContent())!;
 expect(texto).not.toMatch(/[–-]/);
 const cal = numero(texto);
 expect(cal).toBeGreaterThan(1000);
 // Dias de treino da semana mostrada (segunda = 0).
 const classes = await page.locator('.pa-semana .pa-dia').evaluateAll(els => els.map(e => e.className));
 const treino = classes.map((c, i) => (/e-(treino|pernas)/.test(c) ? i : -1)).filter(i => i >= 0);
 expect(treino).toHaveLength(4);
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 // Domingo (antes do início) e a semana inteira: Início e Dieta iguais (a meta do tipo de dia de hoje); os dias de
 // academia (Upper) mostram o número do Plano pronto e nenhum dia mostra faixa.
 let conferidos = 0;
 for (let n = 0; n < 8; n++) {
  const dia = new Date(DOMINGO.getTime() + n * 86_400_000);
  await page.clock.setSystemTime(dia);
  const { inicio, dieta } = await metasDoDia(page);
  if (inicio !== null) expect(inicio, `dia ${dia.toDateString()}`).toBe(dieta);
  const semana = (dia.getDay() + 6) % 7;
  if (treino.includes(semana) && dieta === cal) { expect(inicio, `academia em ${dia.toDateString()}`).toBe(cal); conferidos++; }
 }
 expect(conferidos).toBeGreaterThanOrEqual(2);
});

/**
 * O rodapé fica dentro da coluna do app (#root) e centralizado nela. `tela` é um elemento que só existe na tela medida:
 * espera ele antes de medir, para não ler o rodapé da tela anterior enquanto a nova ainda carrega (T5.9).
 */
async function naColuna(page: Page, tela: Locator, rodape: Locator, nome: string) {
 await expect(tela, `${nome}: a tela abriu`).toBeVisible();
 await expect(rodape).toBeVisible();
 const r = (await rodape.boundingBox())!, col = (await page.locator('#root').boundingBox())!;
 const vw = page.viewportSize()!.width;
 expect(r.x, `${nome}: começa dentro da coluna`).toBeGreaterThanOrEqual(col.x - 0.5);
 expect(r.x + r.width, `${nome}: termina dentro da coluna`).toBeLessThanOrEqual(col.x + col.width + 0.5);
 expect(Math.abs(r.x + r.width / 2 - (col.x + col.width / 2)), `${nome}: centralizado`).toBeLessThanOrEqual(1);
 if (vw >= 768) expect(r.width, `${nome}: não ocupa a janela`).toBeLessThan(vw / 2 + 100);
 else expect(r.width, `${nome}: largura da tela no celular`).toBeGreaterThanOrEqual(vw - 1);
}

for (const largura of [390, 768, 1366]) {
 test(`b) botões fixos de rodapé na coluna do app em ${largura} px`, async ({ page }) => {
  test.setTimeout(150_000);
  mkdirSync(SHOTS, { recursive: true });
  await page.setViewportSize({ width: largura, height: 900 });
  await page.clock.install({ time: DOMINGO });
  await page.goto('./');
  const h1 = (nome: string | RegExp) => page.getByRole('heading', { level: 1, name: nome, exact: typeof nome === 'string' });
  await page.getByRole('button', { name: /^Montar meu plano/ }).click();
  await naColuna(page, h1('Qual é o seu objetivo?'), page.locator('.pa-rodape'), 'Continuar (pergunta 1)');
  await responderT3(page);
  await naColuna(page, h1('Seu plano está pronto!'), page.locator('.pa-rodape'), 'Começar e Ajustar a divisão');
  if (largura === 1366) await page.screenshot({ path: `${SHOTS}/rodape-plano-pronto-1366.png` });
  await page.getByRole('button', { name: 'Começar', exact: true }).click();
  await expect(page).toHaveURL(/#inicio$/);
  await page.goto('#treino/divisoes');
  await naColuna(page, h1('Como você quer dividir seus treinos?'), page.locator('.v2-rodape'), 'Usar a divisão (Divisões)');
  await page.getByRole('radio').first().click();
  await page.locator('.v2-rodape .v2-btn').click();
  await expect(page).toHaveURL(/#treino\/montar\/0$/);
  const adicionar = page.getByRole('link', { name: '+ Adicionar exercício', exact: true });
  await naColuna(page, adicionar, page.locator('.v2-rodape'), 'Montar treino');
  await adicionar.click();
  await expect(page).toHaveURL(/#treino\/biblioteca\/0$/);
  await naColuna(page, h1(/^Adicionar ao /), page.locator('.bi-folha'), 'Biblioteca (folha)');
  await naColuna(page, h1(/^Adicionar ao /), page.locator('.v2-rodape'), 'Biblioteca (rodapé)');
  if (largura === 1366) await page.screenshot({ path: `${SHOTS}/rodape-biblioteca-1366.png` });
 });
}

test('c) aba Treino: os dias de atividade fixa mostram a atividade, no estilo do Plano pronto', async ({ page }) => {
 test.setTimeout(120_000);
 mkdirSync(SHOTS, { recursive: true });
 await page.setViewportSize({ width: 390, height: 844 });
 await planoPronto(page);
 const estilo = async (l: Locator) => l.evaluate(e => { const s = getComputedStyle(e); return [s.backgroundColor, s.color]; });
 const corPP = await estilo(page.getByRole('listitem', { name: 'quarta: Jiu' }));
 await page.getByRole('button', { name: 'Começar', exact: true }).click();
 await expect(page).toHaveURL(/#inicio$/);
 await page.goto('#treino');
 const semana = page.locator('.tm-dias');
 const quarta = semana.getByRole('img', { name: 'quarta: Jiu-jitsu' }), sabado = semana.getByRole('img', { name: 'sábado: Vôlei' });
 await expect(quarta).toHaveText('QJiu');
 await expect(sabado).toHaveText('SVôlei');
 expect(await estilo(quarta)).toEqual(corPP);
 await expect(semana.getByText('–', { exact: true })).toHaveCount(1); // só o domingo fica livre
 await expect(page.getByText('Sua semana · 4 treinos')).toBeVisible();
 await page.locator('.tm-semana').screenshot({ path: `${SHOTS}/semana-aba-treino.png` });
});
