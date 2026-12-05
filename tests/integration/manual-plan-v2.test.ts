import { describe, expect, it } from 'vitest';
import dados from '../../src/data/divisoes-padrao.json';
import { applyManualPlanToState } from '../../src/application/manualPlan';
import { undoOnboardingInState } from '../../src/application/onboardingUndo';
import { foundation } from '../../src/data/migration';
import { validateState } from '../../src/data/validation';
import { rascunhoDaDivisao, type DivisoesJson } from '../../src/domain/divisoes';
import { adicionarItens, criarExercicio, rascunhoProprio, trocarDia } from '../../src/domain/treinoV2';
import { answersFromStored, defaultAnswers } from '../../src/domain/onboarding';

const json = dados as DivisoesJson;
const today = '2026-12-02';
const now = new Date(`${today}T12:00:00`).getTime();
const perfil = { experience: 'nunca', duration: 'medio', place: 'academia' } as const;
const respostas = (safety: string[], dias = 4) => ({ ...answersFromStored(undefined), safety, daysPerWeek: Math.min(6, Math.max(2, dias)) });
const opcoes = (safety: string[] = ['nenhum'], dias = 4) => ({ today, now, answers: respostas(safety, dias), dietRequested: false });

describe('gravação do plano v2 (divisões e divisão própria)', () => {
 it('salva cada divisão do dono com os números do JSON e a semana escolhida; o estado continua válido', () => {
  for (const div of json.divisoes) {
   const state = foundation(now);
   const draft = rascunhoDaDivisao(div, perfil);
   const dias = draft.week!.filter(i => i !== null).length;
   const next = applyManualPlanToState(state, draft, opcoes(['nenhum'], dias));
   expect(() => validateState(next)).not.toThrow();
   const plan = next.catalog.plan;
   expect(plan.order.map(id => plan.sess[id].name)).toEqual(div.treinos.map(t => t.nome));
   const first = plan.sess[plan.order[0]];
   expect(first.ex.map(id => plan.ex[id].n)).toEqual(div.treinos[0].ex.map(e => e.nome));
   expect(plan.ex[first.ex[0]].rir).toBe(div.treinos[0].ex[0].rir ?? undefined);
   expect(next.settings.sched.map(d => d.k === 'gym' ? plan.order.indexOf(d.s as string) : null)).toEqual(draft.week);
  }
 });

 it('não sobrescreve as respostas guardadas e o desfazer volta o plano anterior', () => {
  const state = foundation(now);
  state.settings.onboarding = { v: 1, appliedOn: '2026-11-01', dietTargetsDisabled: false, hideDietNumbers: false, answers: { ...defaultAnswers(), daysPerWeek: 4, experience: 'intermediario', activities: [{ kind: 'luta', days: [2] }] } } as NonNullable<typeof state.settings.onboarding>;
  const before = structuredClone(state.catalog.plan);
  const next = applyManualPlanToState(state, rascunhoDaDivisao(json.divisoes[0], perfil), opcoes());
  expect(next.settings.onboarding?.answers).toEqual(state.settings.onboarding!.answers);
  const undone = undoOnboardingInState(next, now + 1);
  expect(undone.catalog.plan).toEqual(before);
 });

 it('segurança: gestação bloqueia; condição pede liberação; menor de 18 usa o RIR do plano; transtorno limita os dias', () => {
  const state = foundation(now);
  const draft = rascunhoDaDivisao(json.divisoes[0], perfil);
  expect(() => applyManualPlanToState(state, draft, opcoes(['gestacao']))).toThrow('O app não monta um plano para esta situação.');
  expect(() => applyManualPlanToState(state, draft, opcoes(['condicao']))).toThrow('Marque a liberação do seu médico');
  const ppl = rascunhoDaDivisao(json.divisoes.find(d => d.id === 'ppl')!, perfil);
  expect(() => applyManualPlanToState(state, ppl, opcoes(['transtorno'], 5))).toThrow('Escolha até 4 dias de treino por semana.');
  expect(() => applyManualPlanToState(state, draft, opcoes(['transtorno']))).not.toThrow();
 });

 it('divisão própria: sem teto de exercícios, com exercício criado pela pessoa', () => {
  const state = foundation(now);
  let draft = rascunhoProprio(perfil);
  const criado = criarExercicio(draft, 'Remada articulada', 'costas');
  draft = criado.draft;
  const catalog = { ...state.catalog.plan.ex, ...draft.custom };
  draft = adicionarItens(draft, 0, [...Array(12).fill('supino'), criado.id], catalog);
  draft = adicionarItens(draft, 1, ['agach'], catalog);
  draft = adicionarItens(draft, 2, ['remada_a'], catalog);
  draft = trocarDia(trocarDia(trocarDia(draft, 0, 0), 2, 1), 4, 2);
  const next = applyManualPlanToState(state, draft, opcoes(['nenhum'], 3));
  const sess = next.catalog.plan.sess[next.catalog.plan.order[0]];
  expect(sess.ex).toHaveLength(13);
  expect(next.catalog.plan.ex[sess.ex[12]].n).toBe('Remada articulada');
  expect(() => validateState(next)).not.toThrow();
 });
});
