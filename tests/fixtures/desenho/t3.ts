// Respostas dos exemplos do desenho da T3 (docs/redesenho/telas/r6/01 a 09). Usado por tests/visual/t3.spec.ts,
// tests/e2e/v2-t3.spec.ts e pela jornada. Nada aqui vai para o app.
// Recomposição, Intermediário, 4 dias, 45–60 min, jiu-jitsu e vôlei, academia, 27 anos, 71,2 kg, 1,78 m.
import { expect, type Page } from '@playwright/test';

/** Quinta, 4 de dezembro de 2025 (o mesmo relógio da T2). */
export const DATA_T3 = new Date('2025-12-04T12:00:00');

export const RESPOSTAS_T3 = {
 objetivo: 'Recomposição', nivel: 'Intermediário', dias: '4 dias', tempo: '45–60 min',
 atividades: [{ chip: 'Jiu-jitsu', dia: 'quarta' }, { chip: 'Vôlei', dia: 'sábado' }],
 local: 'Academia', idade: '27', peso: '71,2', altura: '1,78', sexo: 'Masculino', rotina: 'Moderado',
 seguranca: 'Nenhuma dessas', naoCome: 'Lactose',
} as const;

const continuar = (page: Page) => page.getByRole('button', { name: 'Continuar', exact: true }).click();
const titulo = (page: Page, t: string) => expect(page.getByRole('heading', { level: 1, name: t, exact: true })).toBeVisible();

/** Responde uma pergunta por vez. `antes` roda com a tela pronta, antes de seguir (para a captura). */
export async function responderT3(page: Page, antes: (tela: string) => Promise<void> = async () => undefined, opcoes: { dores?: 'joelho-e-depois-nao' | 'nao' | 'pular' } = {}) {
 const r = RESPOSTAS_T3;
 await titulo(page, 'Qual é o seu objetivo?');
 await page.getByRole('radio', { name: new RegExp(`^${r.objetivo}`) }).click();
 await antes('Q1'); await continuar(page);
 await titulo(page, 'Há quanto tempo você treina?');
 await page.getByRole('radio', { name: new RegExp(`^${r.nivel}`) }).click();
 await antes('Q2'); await continuar(page);
 await titulo(page, 'Quanto tempo você tem?');
 await page.getByRole('button', { name: r.dias, exact: true }).click();
 await page.getByRole('button', { name: r.tempo, exact: true }).click();
 for (const a of r.atividades) await page.getByRole('button', { name: a.chip, exact: true }).click();
 await antes('Q3');
 for (const a of r.atividades) await page.getByRole('group', { name: `Dias de ${a.chip}` }).getByRole('button', { name: a.dia, exact: true }).click();
 await continuar(page);
 await titulo(page, 'Onde você vai treinar?');
 await page.getByRole('radio', { name: new RegExp(`^${r.local}`) }).click();
 await antes('Q4'); await continuar(page);
 await titulo(page, 'Um pouco sobre você');
 await page.getByLabel('Idade').fill(r.idade);
 await page.getByLabel('Peso').fill(r.peso);
 await page.getByLabel('Altura').fill(r.altura);
 await page.getByRole('button', { name: /^Sexo/ }).click();
 await page.getByRole('radio', { name: r.sexo, exact: true }).click();
 await page.getByRole('button', { name: r.rotina, exact: true }).click();
 await antes('Q5'); await continuar(page);
 await titulo(page, 'Alguma dessas se aplica a você?');
 await page.getByRole('checkbox', { name: r.seguranca }).click();
 await antes('Q6'); await continuar(page);
 await titulo(page, 'Sente dor em algum lugar?');
 const dores = opcoes.dores ?? 'joelho-e-depois-nao';
 if (dores === 'pular') { await antes('Q7'); await page.getByRole('button', { name: 'Pular', exact: true }).click(); }
 else {
  if (dores === 'joelho-e-depois-nao') await page.getByRole('checkbox', { name: /^Joelho/ }).click();
  await antes('Q7');
  await page.getByRole('checkbox', { name: 'Não sinto dor' }).click();
  await continuar(page);
 }
 await titulo(page, 'E a dieta?');
 await page.getByRole('button', { name: r.naoCome, exact: true }).click();
 await antes('Q8');
 await page.getByRole('button', { name: 'Montar meu plano', exact: true }).click();
 await titulo(page, 'Seu plano está pronto!');
 await expect(page.getByRole('button', { name: 'Começar', exact: true })).toBeEnabled();
 await antes('PlanoPronto');
}
