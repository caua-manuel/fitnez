import { describe, expect, it } from 'vitest';
import { canFinish, currentSetIndex, exerciseStatus, moveLater, nextPending, pending, progress, queue, skipExercise, skipSet, unskipExercise, unskipSet } from '../../src/domain/sessionFlow';
import { removePartialWorkout } from '../../src/domain/workoutRecord';

const row = (done = false) => ({ kg: '20', reps: '8', done });

describe('fluxo da sessão', () => {
  it('pula a série do meio, conclui a seguinte e desfaz o pulo', () => {
    const initial = [row(true), row(), row()];
    const rows = skipSet(initial, 1);
    expect(currentSetIndex(rows)).toBe(2);
    expect(skipSet(rows, 0)).toEqual(rows);
    expect(unskipSet(rows, 1)).toEqual(initial);
    expect(exerciseStatus({ A: [...rows.slice(0, 2), row(true)] }, 'A', {})).toBe('feito');
  });

  it('avança depois de pular a última e dá a volta na fila', () => {
    const rows = { A: skipSet([row(true), row()], 1), B: [row()], C: [row()] };
    expect(currentSetIndex(rows.A)).toBeNull();
    expect(nextPending(['A', 'B', 'C'], rows, {}, 'A')).toBe('B');
    expect(nextPending(['A', 'B', 'C'], rows, {}, 'C')).toBe('B');
  });

  it('pula e recupera um exercício parcialmente feito', () => {
    const rows = { A: [row(true), row(), row()], B: [row()] };
    const meta = skipExercise({ later: ['A'] }, 'A');
    expect(exerciseStatus(rows, 'A', meta)).toBe('pulado');
    expect(pending(['A', 'B'], rows, meta)).toEqual([{ exId: 'A', reason: 'faltam 2 séries' }, { exId: 'B', reason: 'não feito' }]);
    expect(exerciseStatus(rows, 'A', unskipExercise(meta, 'A'))).toBe('em andamento');
    // T5.5: regra única de exercício feito (pelo menos 1 série concluída), a mesma do Treino concluído.
    expect(progress(['A', 'B'], rows, meta)).toEqual({ done: 1, total: 2 });
  });

  it('reordena dois exercícios e permite desfazer', () => {
    const ids = ['A', 'B', 'C'];
    const first = moveLater({}, 'B');
    const last = moveLater(first, 'A');
    expect(queue(ids, last)).toEqual(['C', 'B', 'A']);
    expect(queue(ids, first)).toEqual(['A', 'C', 'B']);
    expect(exerciseStatus({ A: [row()] }, 'A', last)).toBe('depois');
  });

  it('volta ao exercício único pendente e não conclui com tudo pulado ou só aquecimento', () => {
    expect(nextPending(['A'], { A: [row()] }, {}, 'A')).toBe('A');
    expect(nextPending(['A'], { A: [row()] }, { skipped: ['A'] }, 'A')).toBeNull();
    expect(canFinish({ A: skipSet([row()], 0), B: [{ ...row(true), kind: 'warm' }] })).toBe(false);
    expect(canFinish({ livre: [row(true)] })).toBe(true);
  });

  it('usa os ids efetivos do treino livre e da troca do dia', () => {
    const ids = ['troca', 'livre'];
    expect(nextPending(ids, { troca: [row()], livre: [row()] }, skipExercise({}, 'troca'), 'troca')).toBe('livre');
  });

  it('cancela apenas o treino parcial, preservando registros que os treinos compartilham', () => {
    const closed = { sessionId: 'A', status: 'done' as const, startedAt: 1, sets: 1, volume: 160 };
    const open = { sessionId: 'B', status: 'partial' as const, startedAt: 2, sets: 0, volume: 0 };
    const day = { workout: open, workouts: { A: closed, B: open }, log: { shared: [row(true)], extra: [row()] }, feel: 3 };
    expect(removePartialWorkout(day, 'B', ['shared', 'extra'], ['shared'])).toEqual({
      workout: closed, workouts: { A: closed }, log: { shared: [row(true)] }, feel: 3,
    });
    expect(removePartialWorkout(day, 'A', ['shared'], [])).toBe(day);
  });
});
