// Ações das 8 perguntas do primeiro acesso v2 (T3, html/r6/01 a 09) para os testes antigos reescritos na T3.
// Dados sintéticos; nada pessoal.
import { expect, type Page } from '@playwright/test';

export const pa = (page: Page) => page.locator('.pa[role=dialog]');
export const continuar = (page: Page) => pa(page).getByRole('button', { name: 'Continuar', exact: true }).click();
export const titulo = (page: Page, nome: string | RegExp) => pa(page).getByRole('heading', { level: 1, name: nome });
export const pergunta = (page: Page, n: number) => expect(pa(page).getByRole('progressbar', { name: 'Progresso' })).toHaveAttribute('aria-valuetext', `Pergunta ${n} de 8`);
export const PRONTO = 'Seu plano está pronto!';

/** App vazio → Boas-vindas → "Montar meu plano" → pergunta 1. */
export async function abrirPerguntas(page: Page) {
 await page.goto('./');
 await page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' }).getByRole('button', { name: /^Montar meu plano/ }).click();
 await pergunta(page, 1);
}

export interface Respostas {
 objetivo?: string; nivel?: string; dias?: number; tempo?: string;
 atividade?: { chip: string; dia: string };
 local?: string;
 idade?: string; peso?: string; altura?: string; sexo?: string;
 seguranca?: string[];
 dores?: 'nao' | 'pular';
 /** 'pular' = Pular na pergunta 8. `cardapio: false` = desliga "Quero um cardápio pronto" (só as metas). */
 dieta?: 'pular' | { cardapio?: boolean; estilo?: string; refeicoes?: number; naoCome?: string[] };
}

/** Responde da pergunta 1 à 8 (a pergunta 1 já aberta) e toca "Montar meu plano". `antes` roda antes de cada Continuar;
 * `aoChegar` roda quando a pergunta abre, antes de qualquer toque (para conferir o foco no título). */
export async function responder(page: Page, r: Respostas = {}, antes: (n: number) => Promise<void> = async () => undefined, aoChegar: (n: number) => Promise<void> = async () => undefined) {
 await pergunta(page, 1); await aoChegar(1);
 await pa(page).getByRole('radio', { name: new RegExp(`^${r.objetivo ?? 'Perder gordura'}`) }).click();
 await antes(1); await continuar(page);
 await pergunta(page, 2); await aoChegar(2);
 await pa(page).getByRole('radio', { name: new RegExp(`^${r.nivel ?? 'Nunca treinei'}`) }).click();
 await antes(2); await continuar(page);
 await pergunta(page, 3); await aoChegar(3);
 await pa(page).getByRole('button', { name: `${r.dias ?? 3} dias`, exact: true }).click();
 await pa(page).getByRole('button', { name: r.tempo ?? '45–60 min', exact: true }).click();
 if (r.atividade) {
  await pa(page).getByRole('button', { name: r.atividade.chip, exact: true }).click();
  await pa(page).getByRole('group', { name: `Dias de ${r.atividade.chip}` }).getByRole('button', { name: r.atividade.dia, exact: true }).click();
 } else await pa(page).getByRole('button', { name: 'Nenhuma', exact: true }).click();
 await antes(3); await continuar(page);
 await pergunta(page, 4); await aoChegar(4);
 await pa(page).getByRole('radio', { name: new RegExp(`^${r.local ?? 'Academia'}`) }).click();
 await antes(4); await continuar(page);
 await pergunta(page, 5); await aoChegar(5);
 await page.getByLabel('Idade').fill(r.idade ?? '30');
 await page.getByLabel('Peso').fill(r.peso ?? '80');
 await page.getByLabel('Altura').fill(r.altura ?? '1,75');
 if (r.sexo) {
  await pa(page).getByRole('button', { name: /^Sexo/ }).click();
  await page.getByRole('radio', { name: r.sexo, exact: true }).click();
 }
 await antes(5); await continuar(page);
 await pergunta(page, 6); await aoChegar(6);
 for (const s of r.seguranca ?? ['Nenhuma dessas']) await pa(page).getByRole('checkbox', { name: new RegExp(`^${s}`) }).click();
 await antes(6); await continuar(page);
 await pergunta(page, 7); await aoChegar(7);
 if (r.dores === 'pular') { await antes(7); await pa(page).getByRole('button', { name: 'Pular', exact: true }).click(); await pergunta(page, 8); await aoChegar(8); }
 else { await pa(page).getByRole('checkbox', { name: 'Não sinto dor' }).click(); await antes(7); await continuar(page);
 await pergunta(page, 8); await aoChegar(8); }
 const d = r.dieta ?? {};
 if (d === 'pular') { await antes(8); await pa(page).getByRole('button', { name: 'Pular', exact: true }).click(); return; }
 if (d.cardapio === false) await pa(page).getByRole('switch', { name: /Quero um cardápio pronto/ }).click();
 if (d.estilo) await pa(page).getByRole('button', { name: d.estilo, exact: true }).click();
 if (d.refeicoes) await pa(page).getByRole('button', { name: `${d.refeicoes} refeições`, exact: true }).click();
 for (const x of d.naoCome ?? []) await pa(page).getByRole('button', { name: x, exact: true }).click();
 await antes(8);
 await pa(page).getByRole('button', { name: 'Montar meu plano', exact: true }).click();
}

/** Espera o Plano pronto com o cardápio já montado (o botão Começar só libera depois). */
export async function planoPronto(page: Page) {
 await expect(titulo(page, PRONTO)).toBeVisible();
 await expect(pa(page).getByText('Montando o cardápio…')).toHaveCount(0);
}
