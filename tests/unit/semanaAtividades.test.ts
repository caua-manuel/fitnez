import { describe, expect, it } from 'vitest';
import { META_SEMANA, atividadesDoDia, resumoDaSemana, semanaDeAtividades } from '../../src/domain/semanaAtividades';
import type { DayRecord } from '../../src/application/repository';

// Issue #22 (ADR 024): a semana conta qualquer atividade, no máximo 1 por dia, e nada zera. Substitui os testes da ofensiva.
// Semana de 30/11 (segunda) a 06/12/2026 (domingo).
const treino = (sessionId = 'A', status: 'done' | 'partial' = 'done'): DayRecord => ({ workouts: { [sessionId]: { sessionId, status, startedAt: 1, sets: 1, volume: 1 } } });
const semana = (days: Record<string, DayRecord>, today = '2026-12-06') => semanaDeAtividades({ days, today });

describe('o que conta num dia', () => {
 it('treino concluído do plano ou livre, jiu-jitsu, vôlei e outro esporte', () => {
  expect(atividadesDoDia(treino())).toEqual(['academia']);
  expect(atividadesDoDia(treino('livre'))).toEqual(['academia']);
  expect(atividadesDoDia({ acts: { bjj: true } })).toEqual(['jiu']);
  expect(atividadesDoDia({ acts: { volei: true } })).toEqual(['volei']);
  expect(atividadesDoDia({ acts: { esporte: true } })).toEqual(['esporte']);
 });
 it('registro antigo com `done` vale academia', () => { expect(atividadesDoDia({ done: true })).toEqual(['academia']); });
 it('treino só aberto, atividade desmarcada e dia sem registro não contam', () => {
  expect(atividadesDoDia(treino('A', 'partial'))).toEqual([]);
  expect(atividadesDoDia({ acts: { bjj: false } })).toEqual([]);
  expect(atividadesDoDia(undefined)).toEqual([]);
 });
 it('dois treinos no mesmo dia são uma atividade só', () => {
  expect(atividadesDoDia({ workouts: { ...treino('A').workouts, ...treino('B').workouts } })).toEqual(['academia']);
 });
});

describe('a semana', () => {
 it('a meta é 5', () => { expect(META_SEMANA).toBe(5); });
 it('um treino e um vôlei em dias diferentes: 2 de 5', () => {
  const s = semana({ '2026-11-30': treino(), '2026-12-05': { acts: { volei: true } } });
  expect(s).toEqual({ dias: [{ day: '2026-11-30', atividades: ['academia'] }, { day: '2026-12-05', atividades: ['volei'] }], feitos: 2, meta: 5, completa: false });
  expect(resumoDaSemana(s)).toBe('2 de 5');
 });
 it('treino e jiu-jitsu no mesmo dia somam 1, com as duas guardadas', () => {
  const s = semana({ '2026-12-01': { ...treino(), acts: { bjj: true } } });
  expect(s.feitos).toBe(1);
  expect(s.dias[0]?.atividades).toEqual(['academia', 'jiu']);
 });
 it('faltar não diminui nada, em qualquer dia da semana', () => {
  const days = { '2026-11-30': treino() };
  for (const today of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-06']) expect(semana(days, today).feitos).toBe(1);
 });
 it('com 5 dias fecha; passar de 5 continua "5 de 5"', () => {
  const dias = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'];
  const cinco = semana(Object.fromEntries(dias.slice(0, 5).map(d => [d, treino()])));
  expect([cinco.feitos, cinco.completa, resumoDaSemana(cinco)]).toEqual([5, true, '5 de 5']);
  const seis = semana(Object.fromEntries(dias.map(d => [d, treino()])));
  expect([seis.completa, resumoDaSemana(seis)]).toEqual([true, '5 de 5']);
 });
 it('vai de segunda a domingo e ignora a semana vizinha e o futuro', () => {
  const days = { '2026-11-29': treino(), '2026-11-30': treino(), '2026-12-06': treino(), '2026-12-07': treino() };
  expect(semana(days, '2026-12-06').dias.map(d => d.day)).toEqual(['2026-11-30', '2026-12-06']);
  expect(semana(days, '2026-12-02').dias.map(d => d.day)).toEqual(['2026-11-30']);
  expect(semana(days, '2026-12-07').dias.map(d => d.day)).toEqual(['2026-12-07']);
 });
 it('não muda os registros', () => {
  const days = Object.freeze({ '2026-11-30': Object.freeze(treino()) }) as Record<string, DayRecord>;
  expect(() => semana(days)).not.toThrow();
 });
});
