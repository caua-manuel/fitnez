import { describe, expect, it } from 'vitest';
import { ESTAGIOS, estagioDe, linhaDoEstagio, proximoEstagio, semanaMostrada, semanasCumpridas, textoDoProximo } from '../../src/domain/frango';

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
  expect(textoDoProximo(12)).toBe('Plano completo');
  // T5.1 d: a semana mostrada começa em 1 (3 semanas cumpridas = semana 4); as regras de estágio não mudam.
  expect(linhaDoEstagio(3)).toBe('Frango focado · semana 4 de 12');
 });

 it('semana mostrada ao usuário: começa em 1 e nunca passa de 12 (T5.1 d)', () => {
  expect(semanaMostrada(0)).toBe(1);
  expect(linhaDoEstagio(0)).toBe('Frango · semana 1 de 12');
  expect(semanaMostrada(3)).toBe(4);
  expect(semanaMostrada(11)).toBe(12);
  expect(semanaMostrada(12)).toBe(12);
  expect(linhaDoEstagio(12)).toBe('Galo Monstro · semana 12 de 12');
  // O estágio continua pelas semanas cumpridas.
  expect(estagioDe(0).nome).toBe('Frango');
  expect(estagioDe(2).nome).toBe('Frango focado');
 });

 it('conta as semanas do plano com a meta cumprida (a mesma regra da sequência)', () => {
  const start = '2026-01-05';
  expect(semanasCumpridas({ days: {}, sched: SCHED, start, today: '2026-03-01' })).toBe(0);
  expect(semanasCumpridas({ days: semanas(3), sched: SCHED, start, today: '2026-01-28' })).toBe(3);
  // Meta de 3 treinos: 2 por semana ainda cumprem (meta − 1); 1 não.
  expect(semanasCumpridas({ days: semanas(2, 2), sched: SCHED, start, today: '2026-01-25' })).toBe(2);
  expect(semanasCumpridas({ days: semanas(2, 1), sched: SCHED, start, today: '2026-01-25' })).toBe(0);
  // Semana em andamento sem a meta ainda não conta; nunca passa de 12.
  expect(semanasCumpridas({ days: semanas(1, 1), sched: SCHED, start, today: '2026-01-06' })).toBe(0);
  expect(semanasCumpridas({ days: semanas(14), sched: SCHED, start, today: '2026-04-30' })).toBe(12);
  // Antes do início: 0.
  expect(semanasCumpridas({ days: semanas(3), sched: SCHED, start: '2026-02-02', today: '2026-01-28' })).toBe(0);
 });
});
