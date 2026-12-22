import { describe, expect, it } from 'vitest';
import { marcarEsporte, marcarTreinoFeito, opcoesDeEsporte, restaurarMarcacao } from '../../src/domain/marcarAtividade';
import { previousSessionVolume } from '../../src/domain/records';
import { atividadesDoDia, semanaDeAtividades } from '../../src/domain/semanaAtividades';
import { lastWorkingSession } from '../../src/domain/setPlaceholder';
import { foundation } from '../../src/data/migration';
import { validateState } from '../../src/data/validation';
import type { DayRecord } from '../../src/application/repository';

// Issue #23: marcar jiu-jitsu, vôlei, outro esporte ou um treino, hoje ou ontem, sem inventar séries nem cargas.
describe('esportes que aparecem para marcar', () => {
 it('jiu-jitsu e vôlei sempre; o esporte da rotina entra com o nome dele', () => {
  expect(opcoesDeEsporte([])).toEqual([{ key: 'bjj', nome: 'Jiu-jitsu' }, { key: 'volei', nome: 'Vôlei' }]);
  expect(opcoesDeEsporte([{ k: 'esporte', label: 'Corrida' }])).toEqual([{ key: 'bjj', nome: 'Jiu-jitsu' }, { key: 'volei', nome: 'Vôlei' }, { key: 'esporte', nome: 'Corrida' }]);
 });
});

describe('marcar e desmarcar esporte', () => {
 it('marca sem mexer no resto do dia e sem mudar a entrada', () => {
  const rec: DayRecord = Object.freeze({ acts: Object.freeze({ gym: true }), notes: { x: 'y' } }) as DayRecord;
  expect(marcarEsporte(rec, 'bjj', true)).toEqual({ acts: { gym: true, bjj: true }, notes: { x: 'y' } });
  expect(marcarEsporte(undefined, 'volei', true)).toEqual({ acts: { volei: true } });
 });
 it('desmarcar a aula tira a sensação e a observação dela, e só', () => {
  const rec: DayRecord = { acts: { bjj: true, volei: true }, feel: 3, notes: { 'aula-bjj': 'guarda', supino: 'banco 3' } };
  expect(marcarEsporte(rec, 'bjj', false)).toEqual({ acts: { bjj: false, volei: true }, notes: { supino: 'banco 3' } });
  expect(marcarEsporte({ ...rec, notes: { 'aula-bjj': 'guarda' } }, 'volei', false)).toEqual({ acts: { bjj: true, volei: false }, feel: 3, notes: { 'aula-bjj': 'guarda' } });
 });
});

describe('desfazer', () => {
 it('volta ao estado anterior, inclusive a sensação da aula', () => {
  const antes: DayRecord = { acts: { bjj: true }, feel: 4, notes: { 'aula-bjj': 'x' } };
  expect(restaurarMarcacao(marcarEsporte(antes, 'bjj', false), antes)).toEqual(antes);
  expect(restaurarMarcacao(marcarTreinoFeito(antes, 'UA', 1), antes)).toEqual(antes);
  expect(restaurarMarcacao(marcarEsporte(undefined, 'volei', true), undefined)).toBeUndefined();
 });
 it('não perde a água registrada depois da marcação', () => {
  expect(restaurarMarcacao({ ...marcarEsporte(undefined, 'volei', true), diet: { water: 2 } }, undefined)).toEqual({ diet: { water: 2 } });
 });
});

describe('marcar treino feito sem séries', () => {
 const feito = marcarTreinoFeito(undefined, 'UA', 1000);
 it('fica concluído, com 0 série, e conta na semana', () => {
  expect(feito.workouts?.UA).toEqual({ sessionId: 'UA', startedAt: 1000, finishedAt: 1000, status: 'done', sets: 0, volume: 0 });
  expect(feito.acts).toEqual({ gym: true });
  expect(feito.log).toBeUndefined();
  expect(atividadesDoDia(feito)).toEqual(['academia']);
 });
 it('não muda a carga sugerida nem a comparação de volume', () => {
  const real: DayRecord = { workouts: { UA: { sessionId: 'UA', startedAt: 1, status: 'done', sets: 3, volume: 900 } }, log: { supino: [{ kg: '30', reps: '8', done: true }] } };
  const days = { '2026-12-01': real, '2026-12-08': feito };
  expect(lastWorkingSession(days, 'supino', '2026-12-15')?.day).toBe('2026-12-01');
  expect(previousSessionVolume(days, 'UA', '2026-12-15')).toBe(900);
 });
 it('treino que ficou aberto é concluído com o que já tinha', () => {
  const aberto: DayRecord = { workouts: { UA: { sessionId: 'UA', startedAt: 5, status: 'partial', sets: 2, volume: 480 } } };
  expect(marcarTreinoFeito(aberto, 'UA', 1000).workouts?.UA).toEqual({ sessionId: 'UA', startedAt: 5, finishedAt: 1000, status: 'done', sets: 2, volume: 480 });
 });
 it('treino livre não marca o dia de academia do plano', () => { expect(marcarTreinoFeito(undefined, 'livre', 1).acts).toBeUndefined(); });
 it('ontem na segunda-feira conta na semana passada', () => {
  const days = { '2026-12-06': feito };
  expect(semanaDeAtividades({ days, today: '2026-12-07' }).feitos).toBe(0);
  expect(semanaDeAtividades({ days, today: '2026-12-06' }).feitos).toBe(1);
 });
 it('passa na validação do backup', () => {
  const s = foundation(Date.UTC(2026, 11, 8, 12)); const id = s.catalog.plan.order[0]!;
  s.history.days['2026-12-07'] = marcarTreinoFeito(undefined, id, 1000);
  expect(() => validateState(structuredClone(s))).not.toThrow();
 });
});
