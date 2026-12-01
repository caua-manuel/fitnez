import { expect, it } from 'vitest';
import { foundation } from '../../src/data/migration';
import { buildPushSummary } from '../../src/domain/pushSummary';

it('resume a rotina, troca de hoje e refeições sem incluir dados das refeições', () => {
 const day = '2026-12-01';
 const state = foundation(Date.parse(day + 'T12:00:00Z'));
 const plan = state.catalog.plan;
 state.history.days[day] = { over: 'UA', diet: { eaten: { almoco: true }, skip: { pos: true }, pick: { cafe: 'opcao' } } };
 const summary = buildPushSummary(state, day);
 expect(summary).toEqual({
  workouts: ['Jiu-jitsu', plan.sess.LW.name, plan.sess.UA.name, 'Jiu-jitsu', plan.sess.UB.name, 'Vôlei', null],
  todayWorkout: { day, name: plan.sess.UA.name },
  diet: { day, pending: 3 },
 });
 expect(buildPushSummary(state, '2026-12-02').todayWorkout).toBeUndefined();
 expect(buildPushSummary(state, '2026-12-02').diet.pending).toBe(5);
});
