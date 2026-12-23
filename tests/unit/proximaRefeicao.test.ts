import { describe, expect, it } from 'vitest';
import { amanhaPrimeiro, nomeParaEscolher, proximaRefeicao } from '../../src/domain/proximaRefeicao';
import type { DietDay, DietOption, MealKey } from '../../src/domain/diet';

// Issue #30: qual refeição mostrar no Início, pela hora e pelo que já foi registrado.
const todas: MealKey[] = ['cafe', 'almoco', 'lanche', 'pos', 'jantar'];
const dia = (eaten: MealKey[] = [], skip: MealKey[] = []): Pick<DietDay, 'eaten' | 'skip'> => ({ eaten: Object.fromEntries(eaten.map(m => [m, true])), skip: Object.fromEntries(skip.map(m => [m, true])) });
const p = (hora: string, d = dia(), treinou = false, meals = todas) => { const [h, m] = hora.split(':').map(Number); return proximaRefeicao({ meals, dia: d, minuto: h! * 60 + m!, treinou }); };

describe('próxima refeição', () => {
 it('segue a hora; a que passou some sem cobrar', () => {
  expect(['06:00', '10:29', '10:30', '14:59', '15:00', '18:29', '18:30', '23:59'].map(h => p(h))).toEqual(['cafe', 'cafe', 'almoco', 'almoco', 'lanche', 'lanche', 'jantar', 'jantar']);
 });
 it('registrada ou pulada dá lugar à próxima; depois da última, nada', () => {
  expect(p('12:00', dia(['almoco']))).toBe('lanche');
  expect(p('12:00', dia(['almoco'], ['lanche']))).toBe('jantar');
  expect(p('20:00', dia(['jantar']))).toBeNull();
 });
 it('o pós-treino só aparece depois de treinar, e passa na frente', () => {
  expect(p('13:45')).toBe('almoco');
  expect(p('13:45', dia(), true)).toBe('pos');
  expect(p('13:45', dia(['pos']), true)).toBe('almoco');
 });
 it('refeição fora do cardápio da pessoa não aparece', () => { expect(p('16:00', dia(), true, ['cafe', 'almoco', 'jantar'])).toBe('jantar'); });
});
describe('ordem no Início', () => {
 it('"Amanhã" vem antes da comida quando o dia já teve resposta ou a partir das 18h', () => {
  expect(amanhaPrimeiro({ respondido: false, minuto: 12 * 60 })).toBe(false);
  expect(amanhaPrimeiro({ respondido: true, minuto: 12 * 60 })).toBe(true);
  expect(amanhaPrimeiro({ respondido: false, minuto: 18 * 60 })).toBe(true);
 });
});
describe('nome da opção', () => {
 const o = (name: string, items: string[]) => ({ key: 'A', name, items, kcal: 1, p: 1, c: 1, g: 1 }) as DietOption;
 it('usa o nome do prato; nunca "Opção A" quando dá para montar pelos itens', () => {
  expect(nomeParaEscolher(o('Omelete', []), 0, 3)).toBe('Omelete');
  expect(nomeParaEscolher(o('Dia de treino', ['Peito de frango grelhado: 150 g', 'Arroz branco cozido: 100 g']), 0, 3)).not.toMatch(/Opção/);
 });
});
