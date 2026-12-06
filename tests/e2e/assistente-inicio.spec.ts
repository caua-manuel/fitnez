import { test, expect, type Page } from '@playwright/test';
import { abrirPerguntas, continuar, pa, pergunta, planoPronto, PRONTO, responder, titulo } from './acoes-primeiro-acesso';

// Assistente de início (ADR 008). Dados sintéticos; nada pessoal.
const stored = (page: Page) => page.evaluate(async () => {
 const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12'))!.name!;
 const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 const state: any = await new Promise((res, rej) => { const r = db.transaction('state').objectStore('state').get('active'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 db.close();
 return state;
});
// T3: as perguntas antigas (passos 1 a 10, resumo, "Começar o plano") deram lugar às 8 perguntas e ao Plano pronto
// (html/r6, ADR 023). Cada teste confere o mesmo que antes, nas telas novas.
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const comecar = (page: Page) => pa(page).getByRole('button', { name: 'Começar', exact: true }).click();

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 page.on('pageerror', e => errors.push(e.message));
 page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem erros de console').toEqual([]); });

async function answer(page: Page, opts: { safety: string; sport?: boolean }) {
 // T2: as Boas-vindas v2 (html/r2/03) abrem antes; "Montar meu plano" leva à pergunta 1.
 await abrirPerguntas(page);
 await expect(titulo(page, 'Qual é o seu objetivo?')).toBeFocused();
 await responder(page, { sexo: 'Masculino', seguranca: [opts.safety], ...(opts.sport ? { atividade: { chip: 'Futebol', dia: 'sábado' } } : {}) }, async n => {
  if (n !== 5) return;
  // Pergunta 6 (saúde): nada pré-marcado e Continuar só depois de marcar. Conferido antes de a resposta ser marcada.
  await continuar(page);
  await pergunta(page, 6);
  for (const c of await pa(page).getByRole('checkbox').all()) await expect(c).toHaveAttribute('aria-checked', 'false');
  await expect(pa(page).getByRole('button', { name: 'Continuar', exact: true })).toHaveAttribute('aria-disabled', 'true');
  await pa(page).getByRole('button', { name: 'Continuar', exact: true }).click({ force: true });
  await expect(pa(page).getByRole('alert')).toHaveText('Marque uma opção para continuar.');
  await page.keyboard.press('Escape');
  await pergunta(page, 5);
 });
 await planoPronto(page);
 await expect(titulo(page, PRONTO)).toBeFocused();
 expect(await noHScroll(page)).toBe(true);
}

test('montar o plano grava, mostra o esporte e permite desfazer', async ({ page }) => {
 await answer(page, { safety: 'Nenhuma dessas', sport: true });
 await expect(pa(page).getByText('Calorias por dia', { exact: true })).toBeVisible();
 await expect(pa(page).getByRole('listitem', { name: 'sábado: Futebol' })).toBeVisible();
 // Escape volta uma pergunta; "Montar meu plano" volta ao Plano pronto.
 await page.keyboard.press('Escape');
 await expect(titulo(page, 'E a dieta?')).toBeVisible();
 await pa(page).getByRole('button', { name: 'Montar meu plano', exact: true }).click();
 await planoPronto(page);
 await comecar(page);
 await expect(pa(page)).toHaveCount(0);
 await expect.poll(async () => (await stored(page)).settings.onboarding?.v).toBe(1);
 const s = await stored(page);
 expect(s.settings.startConfirmed).toBe(true);
 expect(s.settings.sched.some((d: any) => d.k === 'esporte' && d.label === 'Futebol')).toBe(true);
 expect(JSON.stringify(s.settings)).not.toContain('"sex"');
 // T1.1: a aba Treino v2 (r2/04) não lista atividades; a Semana do montar mostra o esporte das respostas ao lado do dia.
 await page.goto('./#treino/divisoes');
 await page.getByRole('radio').first().click();
 await page.getByRole('button', { name: /^Usar / }).click();
 await expect(page).toHaveURL(/#treino\/montar\/0$/);
 await page.goto('./#treino/semana');
 await expect(page.locator('.se-ativ', { hasText: 'Futebol' }).first()).toBeVisible();
 // Perfil: voltar ao plano anterior.
 await page.goto('./#perfil');
 await page.getByRole('button', { name: /Voltar ao plano anterior/ }).click();
 await page.getByRole('dialog').getByRole('button', { name: 'Voltar ao plano anterior' }).click();
 await expect.poll(async () => (await stored(page)).settings.sched.some((d: any) => d.k === 'esporte')).toBe(false);
});

test('segurança: sem metas calculadas e aviso no resumo', async ({ page }) => {
 await answer(page, { safety: 'Tenho ou já tive transtorno alimentar' });
 const avisos = pa(page).getByRole('region', { name: 'Avisos' });
 await expect(avisos.getByText('O app não vai calcular calorias', { exact: false })).toBeVisible();
 await expect(pa(page).getByText('Calorias por dia', { exact: true })).toHaveCount(0);
 await comecar(page);
 await expect.poll(async () => (await stored(page)).settings.onboarding?.hideDietNumbers).toBe(true);
 await page.goto('./#dieta');
 await expect(page.getByText('sem números de metas', { exact: false })).toBeVisible();
 await expect(page.getByText('Meta diária')).toHaveCount(0);
});

test('refazer abre preenchido, nunca sozinho, e o toast desfaz', async ({ page }) => {
 await answer(page, { safety: 'Nenhuma dessas' });
 await comecar(page);
 await expect.poll(async () => (await stored(page)).settings.onboarding?.v).toBe(1);
 await page.evaluate(() => sessionStorage.clear());
 await page.reload();
 await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeVisible();
 await expect(pa(page)).toHaveCount(0);
 await page.goto('./#perfil');
 await page.getByRole('button', { name: /Refazer meu plano/ }).click();
 await pergunta(page, 1);
 await expect(pa(page).getByRole('radio', { name: /^Perder gordura/ })).toHaveAttribute('aria-checked', 'true');
 for (let i = 0; i < 5; i++) await continuar(page);
 // A saúde não é guardada: a pergunta 6 volta sem marcação.
 await pergunta(page, 6);
 await expect(pa(page).getByRole('checkbox', { name: /^Nenhuma dessas/ })).toHaveAttribute('aria-checked', 'false');
 await pa(page).getByRole('checkbox', { name: /^Nenhuma dessas/ }).click(); await continuar(page);
 await pa(page).getByRole('button', { name: 'Pular', exact: true }).click();
 await pa(page).getByRole('button', { name: 'Pular', exact: true }).click();
 await expect(titulo(page, PRONTO)).toBeVisible();
 await pa(page).getByRole('button', { name: /^Começa em/ }).click();
 await expect(page.getByRole('radio', { name: /Manter a data atual/ })).toHaveAttribute('aria-checked', 'true');
 await page.getByRole('button', { name: 'Pronto', exact: true }).click();
 await expect(pa(page).getByText('Seus registros, notas e medidas continuam salvos', { exact: false })).toBeVisible();
 const before = (await stored(page)).revision;
 await comecar(page);
 await expect.poll(async () => (await stored(page)).revision).toBeGreaterThan(before);
 const applied = (await stored(page)).revision;
 await page.getByRole('button', { name: 'Desfazer' }).first().click();
 await expect.poll(async () => (await stored(page)).revision).toBeGreaterThan(applied);
});
