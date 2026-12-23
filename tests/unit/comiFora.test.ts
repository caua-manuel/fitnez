import { describe, expect, it } from 'vitest';
import { dayTotals, markEaten, type DietDay, type DietOption, type MealKey } from '../../src/domain/diet';
import { avisoSemEstimativa, comiOutraCoisa, linhaDaRefeicao } from '../../src/domain/dietaV2';
import { exportDietCsv } from '../../src/domain/csv';

// Issue #29: comer fora sem calorias não é 0 kcal.
const vazio = (): DietDay => ({ pick: {}, eaten: {}, skip: {}, water: 0, crea: false });
const ovo: DietOption = { key: 'A', name: 'Ovos', items: ['2 ovos'], kcal: 300, p: 20, c: 5, g: 15 } as DietOption;
const cat = { cafe: [ovo], almoco: [], lanche: [], pos: [], jantar: [] } as Record<MealKey, DietOption[]>;

describe('Comi fora', () => {
 const d = comiOutraCoisa(markEaten(vazio(), 'cafe', ovo), 'almoco', '', null);
 it('conta como refeição, fica fora da soma e o dia avisa', () => {
  expect(dayTotals(d, cat)).toEqual({ kcal: 300, p: 20, c: 5, g: 15, eatenCount: 2, mealCount: 5, semEstimativa: 1 });
  expect([avisoSemEstimativa(0), avisoSemEstimativa(1), avisoSemEstimativa(2)]).toEqual([null, '1 refeição sem estimativa', '2 refeições sem estimativa']);
 });
 it('a linha nunca mostra 0 kcal nem 0 g; registro antigo sem calorias aparece igual', () => {
  expect(linhaDaRefeicao([], d, 'almoco')).toMatchObject({ titulo: 'Comi fora', detalhe: 'sem estimativa' });
  const antigo: DietDay = { ...vazio(), eaten: { almoco: true }, consumed: { almoco: { key: 'outra', name: 'Outra coisa', kcal: 0, p: 0, c: 0, g: 0 } } };
  expect(linhaDaRefeicao([], antigo, 'almoco').detalhe).toBe('sem estimativa');
  expect(linhaDaRefeicao([], comiOutraCoisa(vazio(), 'almoco', 'Pizza', 800), 'almoco')).toMatchObject({ titulo: 'Pizza', detalhe: '800 kcal' });
 });
 it('a planilha deixa em branco o que ninguém informou', () => {
  expect(exportDietCsv({ '2026-12-22': { diet: d as never } }, cat)).toMatch(/Almoço;outra;Comi fora;;;;;/);
  expect(exportDietCsv({ '2026-12-22': { diet: comiOutraCoisa(vazio(), 'almoco', 'Pizza', 800) as never } }, cat)).toMatch(/Almoço;outra;Pizza;800;;;;/);
 });
});
