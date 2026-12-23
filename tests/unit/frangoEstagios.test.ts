import { describe, expect, it } from 'vitest';
import { ESTAGIOS, estagioDe, linhaDoEstagio, TROCA_DE_REGRA, nasUltimas12, proximoEstagio, semanasAlcancadas, textoDoProximo } from '../../src/domain/frango';

const gym = (s: string) => ({ k: 'gym', s });
const SCHED = [gym('A'), { k: 'rest' }, gym('B'), { k: 'rest' }, gym('C'), { k: 'rest' }, { k: 'rest' }];
const feito = { workouts: { A: { sessionId: 'A', status: 'done', startedAt: 1, finishedAt: 2 } } };
/** Dias com treino concluído em `n` semanas seguidas a partir de 2026-01-05 (segunda), `porSemana` treinos cada. */
function semanas(n: number, porSemana = 3) {
 const days: Record<string, unknown> = {};
 for (let w = 0; w < n; w++) for (let i = 0; i < porSemana; i++) {
  const d = new Date(Date.UTC(2026, 0, 5 + w * 7 + i * 2));
  days[d.toISOString().slice(0, 10)] = feito;
 }
 return days as never;
}

describe('estágios do Frango (R4)', () => {
 it('fronteiras: 1, 2, 5, 6, 11 e 12 semanas', () => {
  expect(estagioDe(0).nome).toBe('Frango');
  expect(estagioDe(1).nome).toBe('Frango');
  expect(estagioDe(2).nome).toBe('Frango focado');
  expect(estagioDe(5).nome).toBe('Frango focado');
  expect(estagioDe(6).nome).toBe('Frango forte');
  expect(estagioDe(11).nome).toBe('Frango forte');
  expect(estagioDe(12).nome).toBe('Galo Monstro');
  expect(ESTAGIOS.map(e => e.pose)).toEqual(['estagio-1', 'estagio-2', 'estagio-3', 'estagio-4']);
 });

 it('o próximo estágio e quantas semanas faltam', () => {
  expect(proximoEstagio(3)).toEqual({ estagio: ESTAGIOS[2], faltam: 3 });
  expect(textoDoProximo(3)).toBe('Frango forte em 3 semanas');
  expect(textoDoProximo(1)).toBe('Frango focado em 1 semana');
  expect(textoDoProximo(11)).toBe('Galo Monstro em 1 semana');
  expect(proximoEstagio(12)).toBeNull();
  expect(textoDoProximo(12)).toBe('Último estágio');
  expect(linhaDoEstagio(3)).toBe('Frango focado · 3 semanas alcançadas');
  expect(linhaDoEstagio(1)).toBe('Frango · 1 semana alcançada');
 });

 const conta = (days: unknown, today: string, start = '2026-01-05') => semanasAlcancadas({ days: days as never, sched: SCHED, start, today }).length;
 it('antes da troca, a regra antiga continua valendo: ninguém perde estágio', () => {
  expect(conta({}, '2026-03-01')).toBe(0);
  expect(conta(semanas(3), '2026-01-28')).toBe(3);
  expect(conta(semanas(2, 2), '2026-01-25')).toBe(2); // meta de 3: 2 ainda cumprem
  expect(conta(semanas(2, 1), '2026-01-25')).toBe(0);
  expect(conta(semanas(1, 1), '2026-01-06')).toBe(0); // em andamento
  expect(conta(semanas(14), '2026-04-30')).toBe(12);
  expect(conta(semanas(3), '2026-01-28', '2026-02-02')).toBe(0);
 });
});

describe('Frango pelas semanas alcançadas (issue #33)', () => {
 /** `n` atividades por semana, em dias diferentes, a partir de uma segunda. */
 const atividades = (segunda: string, porSemana: number[]) => Object.fromEntries(porSemana.flatMap((n, w) => Array.from({ length: n }, (_, i) => { const d = new Date(Date.parse(segunda + 'T00:00:00Z') + (w * 7 + i) * 86400000).toISOString().slice(0, 10); return [d, { acts: { bjj: true } }]; })));
 const lista = (days: unknown, today: string) => semanasAlcancadas({ days: days as never, sched: SCHED, start: TROCA_DE_REGRA, today });
 it('conta com 5 atividades de qualquer tipo; 4 não chega', () => {
  expect(lista(atividades(TROCA_DE_REGRA, [5, 4, 6]), '2027-01-17')).toEqual([TROCA_DE_REGRA, '2027-01-11']);
 });
 it('depois da troca, só os treinos do plano não bastam', () => {
  const tres = Object.fromEntries(['2026-12-28', '2026-12-30', '2027-01-01'].map(d => [d, feito]));
  expect(lista(tres, '2027-01-03')).toEqual([]);
 });
 it('uma semana fraca, ou várias, nunca diminui o total', () => {
  const days = atividades(TROCA_DE_REGRA, [5, 5, 0, 1, 0]);
  const totais = ['2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31', '2027-06-30'].map(t => lista(days, t).length);
  expect(totais).toEqual([2, 2, 2, 2, 2]);
  expect(estagioDe(2).nome).toBe('Frango focado');
 });
 it('histórico misto: a troca soma as semanas antigas e as novas, sem contar duas vezes', () => {
  const days = { ...(semanas(3) as object), ...atividades('2026-01-05', [5]), ...atividades(TROCA_DE_REGRA, [5]) };
  expect(semanasAlcancadas({ days: days as never, sched: SCHED, start: '2026-01-05', today: '2027-01-03' })).toHaveLength(4);
 });
 it('últimas 12 semanas, contando a atual', () => {
  const l = lista(atividades(TROCA_DE_REGRA, Array(14).fill(5)), '2027-04-04');
  expect(l).toHaveLength(14);
  expect(nasUltimas12(l, '2027-04-04')).toBe(12);
  expect(nasUltimas12(l, '2027-12-31')).toBe(0);
 });
});
