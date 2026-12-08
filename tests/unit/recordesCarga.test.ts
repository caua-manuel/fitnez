import { describe, expect, it } from 'vitest';
import { ehDoMes, quando, recordesDeCarga } from '../../src/domain/recordesCarga';

const plan = { ex: { LP: { n: 'Leg press', s: [3], r: ['10'], m: 'kg' }, SR: { n: 'Supino reto', s: [3], r: ['8'], m: 'kg' }, PR: { n: 'Prancha', s: [3], r: ['30'], m: 's' } } } as never;
const serie = (kg: number, reps: number, extra: Record<string, unknown> = {}) => ({ kg: String(kg), reps: String(reps), done: true, ...extra });
const dia = (log: Record<string, unknown[]>) => ({ log }) as never;

describe('recordes de carga (R4)', () => {
 it('o recorde atual de cada exercício, com o ganho sobre o anterior; a primeira vez não é recorde', () => {
  const days = {
   '2025-11-01': dia({ LP: [serie(120, 10)], SR: [serie(47.5, 8)], PR: [serie(0, 30)] }),
   '2025-11-20': dia({ LP: [serie(130, 10), serie(130, 8)] }),
   '2025-11-25': dia({ SR: [serie(50, 8), serie(55, 1, { done: false }), serie(60, 2, { kind: 'warm' })] }),
   '2025-12-04': dia({ LP: [serie(140, 10)] }),
  };
  const r = recordesDeCarga(days, plan, '2025-12-04');
  expect(r.map(x => [x.nome, x.dia, x.kg, x.reps, x.ganho])).toEqual([
   ['Leg press', '2025-12-04', 140, 10, 10],
   ['Supino reto', '2025-11-25', 50, 8, 2.5],
  ]);
  expect(r.filter(x => ehDoMes(x, '2025-12-04')).map(x => x.nome)).toEqual(['Leg press']);
  // Só a primeira vez: nada.
  expect(recordesDeCarga({ '2025-11-01': dia({ LP: [serie(120, 10)] }) }, plan, '2025-12-04')).toEqual([]);
  // Dias depois de hoje não contam.
  expect(recordesDeCarga(days, plan, '2025-11-30').map(x => x.kg)).toEqual([50, 130]);
 });

 it('quando: hoje, ontem, dias, semanas e meses', () => {
  expect(quando('2025-12-04', '2025-12-04')).toBe('hoje');
  expect(quando('2025-12-03', '2025-12-04')).toBe('ontem');
  expect(quando('2025-11-29', '2025-12-04')).toBe('há 5 dias');
  expect(quando('2025-11-25', '2025-12-04')).toBe('há 9 dias');
  expect(quando('2025-11-13', '2025-12-04')).toBe('há 3 semanas');
  expect(quando('2025-11-03', '2025-12-04')).toBe('há 1 mês');
  expect(quando('2025-08-01', '2025-12-04')).toBe('há 4 meses');
 });
});
