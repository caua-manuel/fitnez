import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { createRepository } from '../../src/data/index';
import { foundation } from '../../src/data/migration';
import { validateState } from '../../src/data/validation';
import { exportLoadsCsv } from '../../src/domain/csv';
import { personalRecords } from '../../src/domain/records';
import { sessionVolume, countDoneSets, type SetEntry } from '../../src/domain/workout';

const date = '2026-11-23';
const now = Date.parse(`${date}T12:00:00Z`);
const initial = () => foundation(now);
const done = { kg: '20', reps: '8', done: true };
const skipped = { kg: '90', reps: '20', done: false, skip: true } as const;
const meta = { sessionId: 'UA', startedAt: now, status: 'partial', sets: 1, volume: 160 } as const;

describe('dados de treino da R1', () => {
  it('continua aceitando o estado e o registro anteriores à R1', () => {
    const state = initial();
    state.history.days[date] = { log: { supino: [done] }, workout: meta };
    expect(() => validateState(state)).not.toThrow();
  });

  it.each([
    { log: { supino: [{ ...skipped, done: true }] } },
    { log: { supino: [{ ...skipped, skip: false }] } },
    { workout: { ...meta, skipped: 'supino' } },
    { workout: { ...meta, later: [1] } },
    { workout: { ...meta, later: Array.from({ length: 11 }, (_, i) => `ex-${i}`) } },
    { workout: { ...meta, feel: 5 } },
  ])('rejeita campos inválidos: %j', record => {
    const state = initial();
    state.history.days[date] = record as typeof state.history.days[string];
    expect(() => validateState(state)).toThrow();
  });

  it('faz ida e volta pelo backup e ignora a série pulada no CSV, volume, contagem e recordes', async () => {
    const state = initial();
    const workout = { ...meta, skipped: ['remada'], later: ['supino'], feel: 'pesado' } as const;
    const workoutMeta = { ...workout, skipped: [...workout.skipped], later: [...workout.later] };
    const data = { log: { supino: [done, skipped] }, feel: 4, workout: workoutMeta, workouts: { UA: workoutMeta } };
    state.history.days[date] = data;
    const repo = () => createRepository({ indexedDB: new IDBFactory(), storage: null, now: () => now });
    const source = repo(), target = repo();
    try {
      await source.initialize();
      const imported = await source.prepareImport(JSON.stringify({ v: 3, app: 'treino12', exportedAt: now, state }));
      await source.confirmImport(imported);
      const backup = await source.export();
      await target.initialize();
      await target.confirmImport(await target.prepareImport(backup.text));
      const days = (await target.read()).history.days;
      const baseline = { [date]: { ...data, log: { supino: [done] } } };
      const csvBaseline = { [date]: { ...data, log: { supino: [done, { kg: '90', reps: '20', done: false }] } } };
      expect(days[date]).toEqual(data);
      const rows = days[date]!.log!.supino! as SetEntry[];
      expect(sessionVolume([rows])).toBe(160);
      expect(countDoneSets([rows])).toBe(1);
      expect(exportLoadsCsv(days, state.catalog.plan)).toBe(exportLoadsCsv(csvBaseline, state.catalog.plan));
      expect(personalRecords(days, 'supino', state.catalog.plan.ex.supino)).toEqual(personalRecords(baseline, 'supino', state.catalog.plan.ex.supino));
    } finally {
      source.close(); target.close();
    }
  });
});
