import { test, expect, type Page } from '@playwright/test';
import { abrirPerguntas, pa, pergunta, planoPronto, responder, titulo } from './acoes-primeiro-acesso';

// ADR 013, etapa 3 (frontend): telas A e B do assistente, prévia do cardápio no resumo, Dieta com o cardápio gerado,
// "Trocar este alimento" com desfazer e um desfazer só para plano e cardápio. Dados sintéticos; nada pessoal.
// T3: as telas A e B viraram a pergunta 8 (E a dieta?) e o resumo virou o Plano pronto (html/r6, ADR 023).
// SHOTS=1 grava as capturas em docs/antes-depois/depois/cardapio-*.png.
const stored = (page: Page) => page.evaluate(async () => {
 const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12'))!.name!;
 const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 const state: any = await new Promise((res, rej) => { const r = db.transaction('state').objectStore('state').get('active'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 db.close();
 return state;
});
const comecar = (page: Page) => pa(page).getByRole('button', { name: 'Começar', exact: true }).click();
const shots = process.env.SHOTS === '1';
const shot = async (page: Page, name: string) => { if (shots) await page.screenshot({ path: `docs/antes-depois/depois/cardapio-${name}.png`, fullPage: true }); };

test.use({ viewport: { width: 390, height: 844 } });
test.beforeEach(async ({ page }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 page.on('pageerror', e => errors.push(e.message));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem erros de console').toEqual([]); });

interface Run { safety: string; goal: string; sex: string; age: string; h: string; w: string; style?: string; allergy?: string; meals?: number; soProteina?: boolean; theme?: string }
async function answer(page: Page, r: Run) {
 // T2: as Boas-vindas v2 (html/r2/03) abrem antes das perguntas.
 await abrirPerguntas(page);
 await responder(page, {
  objetivo: r.goal, nivel: 'Intermediário', seguranca: [r.safety], sexo: r.sex, idade: r.age, altura: r.h, peso: r.w,
  dieta: { ...(r.soProteina ? { cardapio: false } : {}), estilo: r.style, refeicoes: r.meals, naoCome: r.allergy ? [r.allergy] : [] },
 }, async n => {
  if (n === 3) {
   // Tempo por treino na pergunta 3; o local tem a pergunta 4 só para ele.
   await expect(pa(page).getByRole('group', { name: 'Tempo por treino' })).toBeVisible();
  }
  if (n === 4) await expect(titulo(page, 'Onde você vai treinar?')).toBeVisible();
  if (n === 8) {
   if (!r.soProteina) await expect(pa(page).getByRole('group', { name: 'Refeições por dia' })).toBeVisible();
   if (r.theme) await shot(page, `pergunta-8-${r.theme}`);
  }
 }, async n => {
  if (n === 8) { await expect(titulo(page, 'E a dieta?')).toBeFocused(); await pergunta(page, 8); }
 });
 await planoPronto(page);
}

for (const theme of ['claro', 'escuro'] as const) {
 test(`onívoro, 4 refeições, ganhar massa: cardápio, troca, desfazer e desfazer o assistente (${theme})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: theme === 'escuro' ? 'dark' : 'light' });
  await answer(page, { safety: 'Nenhuma dessas', goal: 'Ganhar massa', sex: 'Masculino', age: '30', h: '1,80', w: '80', allergy: 'Amendoim', meals: 4, theme });
  await expect(pa(page).getByText('4 refeições, A, B e C', { exact: true })).toBeVisible();
  const avisos = pa(page).getByRole('region', { name: 'Avisos' });
  await expect(avisos.getByText('Confira os rótulos.', { exact: false })).toBeVisible();
  await avisos.scrollIntoViewIfNeeded();
  await shot(page, `resumo-${theme}`);
  const before = await stored(page);
  await comecar(page);
  await expect(pa(page)).toHaveCount(0);
  await expect.poll(async () => (await stored(page)).catalog.diet.almoco?.[0]?.foods?.length ?? 0).toBeGreaterThan(0);
  const s = await stored(page);
  expect(s.catalog.diet.pos).toEqual([]);
  expect(s.settings.onboarding.answers.food.mealsPerDay).toBe(4);

  await page.goto('./#dieta');
  const meals = page.getByRole('list', { name: 'Refeições' }).getByRole('listitem');
  await expect(meals).toHaveCount(4);
  await expect(page.getByText('Pós-treino')).toHaveCount(0);
  await expect(page.getByText('Confira os rótulos.', { exact: false })).toBeVisible();
  await page.goto('./#dieta/almoco');
  // T5.1 a: a opção do cardápio aparece pelo tipo de dia de hoje, como "Opção A" (antes, "Dia de treino" e "Dia de descanso").
  await expect(page.getByRole('radiogroup', { name: 'Escolha uma opção' }).getByRole('radio', { name: /^Opção A/ })).toBeVisible();
  await expect(page.getByText(/^Dia de (treino|descanso)$/)).toHaveCount(0);
  // T4: os alimentos (com "Trocar") aparecem na opção aberta da refeição (html/r3/02).
  await page.getByRole('radiogroup', { name: 'Escolha uma opção' }).getByRole('radio').first().click();
  await shot(page, `dieta-${theme}`);
  const first = page.getByRole('button', { name: /^Trocar este alimento/ }).first();
  const label = await first.getAttribute('aria-label');
  await first.click();
  await expect(page.getByRole('status').filter({ hasText: 'Alimento trocado' })).toHaveCount(1);
  await expect.poll(async () => JSON.stringify((await stored(page)).catalog.diet.almoco)).not.toBe(JSON.stringify(s.catalog.diet.almoco));
  await expect(page.getByRole('button', { name: label! })).toHaveCount(0);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect.poll(async () => JSON.stringify((await stored(page)).catalog.diet.almoco)).toBe(JSON.stringify(s.catalog.diet.almoco));

  // Um desfazer só: plano e cardápio voltam juntos.
  await page.goto('./#perfil');
  await page.getByRole('button', { name: /Voltar ao plano anterior/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Voltar ao plano anterior' }).click();
  await expect.poll(async () => JSON.stringify((await stored(page)).catalog.diet)).toBe(JSON.stringify(before.catalog.diet));
  expect((await stored(page)).settings.onboarding).toBeUndefined();
 });
}

test('vegetariana, 3 refeições: só café, almoço e jantar', async ({ page }) => {
 await answer(page, { safety: 'Nenhuma dessas', goal: 'Perder gordura', sex: 'Feminino', age: '25', h: '1,65', w: '62', style: 'Vegetariano', meals: 3 });
 await expect(pa(page).getByText('3 refeições, A, B e C', { exact: true })).toBeVisible();
 await comecar(page);
 await expect.poll(async () => (await stored(page)).catalog.diet.jantar?.[0]?.foods?.length ?? 0).toBeGreaterThan(0);
 await page.goto('./#dieta');
 await expect(page.getByRole('list', { name: 'Refeições' }).getByRole('listitem')).toHaveCount(3);
 const ids = JSON.stringify((await stored(page)).catalog.diet);
 for (const id of ['frango_peito', 'patinho_moido', 'tilapia', 'atum_agua']) expect(ids).not.toContain(id);
});

test('menor de 18: sem cardápio, Dieta com o plano padrão', async ({ page }) => {
 await answer(page, { safety: 'Tenho menos de 18 anos', goal: 'Ganhar massa', sex: 'Masculino', age: '16', h: '1,70', w: '60' });
 await expect(pa(page).getByText('Para o seu caso, o ideal é montar a alimentação com nutricionista ou médico.', { exact: false })).toBeVisible();
 const before = JSON.stringify((await stored(page)).catalog.diet);
 await comecar(page);
 await expect(pa(page)).toHaveCount(0);
 // Espera a gravação do plano antes de comparar (senão compara o estado anterior e passa à toa).
 await expect.poll(async () => (await stored(page)).settings.onboarding?.v).toBe(1);
 expect(JSON.stringify((await stored(page)).catalog.diet)).toBe(before);
 await page.goto('./#dieta');
 await expect(page.getByRole('list', { name: 'Refeições' }).getByRole('listitem')).toHaveCount(5);
 await expect(page.getByRole('button', { name: /Trocar este alimento/ })).toHaveCount(0);
});

test('só bater a proteína: só metas, sem cardápio', async ({ page }) => {
 await answer(page, { safety: 'Nenhuma dessas', goal: 'Recomposição', sex: 'Masculino', age: '28', h: '1,75', w: '75', soProteina: true });
 await expect(pa(page).getByText('Coma do seu jeito.', { exact: false })).toBeVisible();
 await expect(pa(page).getByText('Proteína', { exact: true })).toBeVisible();
 const before = JSON.stringify((await stored(page)).catalog.diet);
 await comecar(page);
 await expect(pa(page)).toHaveCount(0);
 await expect.poll(async () => (await stored(page)).settings.onboarding?.answers.food?.dedication).toBe('proteina');
 expect(JSON.stringify((await stored(page)).catalog.diet)).toBe(before);
});
