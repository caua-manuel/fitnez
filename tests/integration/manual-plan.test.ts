import { afterEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { applyManualPlan, applyManualPlanToState } from '../../src/application/manualPlan';
import type { Repository, StateV3 } from '../../src/application/repository';
import { createRepository } from '../../src/data';
import { foundation } from '../../src/data/migration';
import { defaultDietTargets, withDietTargetsVersion } from '../../src/domain/dietTargets';
import { addManualExercise, createManualDraft } from '../../src/domain/manualPlan';
import { defaultAnswers } from '../../src/domain/onboarding';
import { undoAssistantPlan } from '../../src/features/assistente/undo';

const today = '2026-11-19';
const now = new Date(`${today}T12:00:00`).getTime();
const answers = { ...defaultAnswers(), safety: ['nenhum'], experience: 'intermediario' };
const opts = { today, now, answers, dietRequested: false };
let repository: Repository | undefined;
afterEach(() => { repository?.close(); });

function draft(state: StateV3) {
 let plan = createManualDraft('intermediario', 'medio', 3);
 for (const [index, id] of ['supino', 'stiff', 'remada_a'].entries()) plan = addManualExercise(plan, index, id, state.catalog.plan.ex);
 return plan;
}

function existing(state: StateV3) {
 const targets = defaultDietTargets();
 targets.days.academia = { kcal: 2300, carbs: 280 };
 state.settings.dietTargets = withDietTargetsVersion(undefined, '2026-11-01', targets);
 state.history.days['2026-11-10'] = {
  over: 'UA',
  workout: { sessionId: 'UA', startedAt: 1, status: 'done', sets: 1, volume: 100 },
  log: { supino: [{ kg: '20', reps: '5', done: true }], 'manual-ex-1-supino': [{ reps: '3', done: true }] },
 };
 state.history.days['2026-11-11'] = { over: 'manual-treino-1', done: true };
 return state;
}

describe('aplicação do plano manual', () => {
 it('salva e desfaz em IndexedDB preservando plano anterior, rotina, metas, cardápio e registros', async () => {
  const repo = repository = createRepository({ indexedDB: new IDBFactory(), storage: { getItem: () => null }, storageManager: {}, basePath: '/plano-manual/', now: () => now });
  const original = (await repo.initialize()).state;
  const before = await repo.save({ state: existing(original), expectedRevision: original.revision });
  const applied = await applyManualPlan(repo, { ...opts, draft: draft(before), expectedRevision: before.revision });
  expect(applied.revision).toBe(before.revision + 1);
  expect(applied.catalog.plan.order).toHaveLength(3);
  expect(applied.catalog.plan.order).not.toContain('manual-treino-1');
  expect(applied.catalog.plan.sess.UA).toEqual(before.catalog.plan.sess.UA);
  expect(applied.catalog.plan.ex.supino).toEqual(before.catalog.plan.ex.supino);
  expect(applied.catalog.plan.ex['manual-ex-1-supino']).toBeUndefined();
  expect(applied.settings.sched.filter(day => day.k === 'gym').map(day => day.s).sort()).toEqual([...applied.catalog.plan.order].sort());
  expect(applied.settings.dietTargets).toEqual(before.settings.dietTargets);
  expect(applied.catalog.diet).toEqual(before.catalog.diet);
  expect(applied.history).toEqual(before.history);

  const undone = await undoAssistantPlan(repo);
  expect(undone.catalog.plan).toEqual(before.catalog.plan);
  expect(undone.settings.sched).toEqual(before.settings.sched);
  expect(undone.settings.dietTargets).toEqual(before.settings.dietTargets);
  expect(undone.history).toEqual(before.history);
  const again = await applyManualPlan(repo, { ...opts, draft: draft(undone), expectedRevision: undone.revision });
  expect(again.catalog.plan.order.filter(id => applied.catalog.plan.order.includes(id))).toEqual([]);
  expect(Object.keys(again.catalog.plan.ex).filter(id => /^manual-ex/.test(id) && Object.hasOwn(applied.catalog.plan.ex, id))).toEqual([]);
 });

 it('só atualiza metas ao pedir e usa o cálculo do assistente', () => {
  const state = existing(foundation(now));
  const input = { ...answers, goal: 'recomp', body: { age: 30, heightCm: 175, weightKg: 80, sex: 'm' } };
  const skipped = applyManualPlanToState(state, draft(state), { ...opts, answers: input });
  expect(skipped.settings.dietTargets).toEqual(state.settings.dietTargets);
  const chosen = applyManualPlanToState(state, draft(state), { ...opts, answers: input, dietRequested: true });
  expect(chosen.settings.dietTargets?.versions.at(-1)?.from).toBe(today);
 });

 it('revalida bloqueios, liberação e estado vazio na aplicação', () => {
  const state = foundation(now);
  const training = draft(state);
  expect(() => applyManualPlanToState(state, training, { ...opts, answers: { ...answers, safety: ['gestacao'] } })).toThrow('O app não monta um plano para esta situação.');
  expect(() => applyManualPlanToState(state, training, { ...opts, answers: { ...answers, safety: ['condicao'] } })).toThrow('Marque a liberação do seu médico');
  expect(() => applyManualPlanToState(state, createManualDraft('intermediario', 'medio', 3), opts)).toThrow('Escolha ao menos um exercício');
 });
});
