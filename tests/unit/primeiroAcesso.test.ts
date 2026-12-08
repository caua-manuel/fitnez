import { describe, expect, it } from 'vitest';
import dados from '../../src/data/divisoes-padrao.json';
import { applyManualPlanToState } from '../../src/application/manualPlan';
import { foundation } from '../../src/data/migration';
import { validateState } from '../../src/data/validation';
import { recomendarDivisao, type DivisoesJson } from '../../src/domain/divisoes';
import { buildOnboardingPreview, defaultAnswers, validateOnboardingAnswers, type OnboardingAnswers } from '../../src/domain/onboarding';
import { dayTargetFor } from '../../src/domain/dietTargets';
import { dayTypeFor } from '../../src/features/dieta/dietData';
import { caloriasDoPlano, caminhoDoPlano, notaDasAtividades, rascunhoDoPrimeiroAcesso, semanaComAtividades, semTrocaTexto, trocarEvitados } from '../../src/domain/primeiroAcesso';
import { centimetros, paraAnswers, respostasIniciais } from '../../src/features/v2/primeiro-acesso/respostas';

// T3 (ADR 021): qual plano sai do primeiro acesso, a semana com as atividades e a troca dos aparelhos evitados.
const json = dados as DivisoesJson;
const divisao = (id: string) => json.divisoes.find(d => d.id === id)!;
const today = '2026-12-02';
const now = new Date(`${today}T12:00:00`).getTime();
const base = (extra: Partial<OnboardingAnswers> = {}): OnboardingAnswers => ({
 ...defaultAnswers(), safety: ['nenhum'], goal: 'recomp', experience: 'intermediario', daysPerWeek: 4, duration: 'medio', place: 'academia',
 activities: [{ kind: 'luta', days: [2] }], body: { sex: 'm', age: 27, heightCm: 178, weightKg: 71.2, lifestyle: 'moderado' }, ...extra,
});

describe('caminho do plano (Plano pronto)', () => {
 it('academia, sem marcação e adulto: a divisão recomendada; 4 dias + jiu-jitsu = Upper / Lower + esporte', () => {
  const a = base();
  expect(caminhoDoPlano(a)).toBe('divisao');
  expect(recomendarDivisao(a)).toBe('upper-lower-esporte');
  expect(recomendarDivisao(base({ daysPerWeek: 3, activities: [] }))).toBe('full-body');
 });
 it('casa, qualquer marcação, menos de 18 pela idade ou 60 anos ou mais: o motor de hoje', () => {
  expect(caminhoDoPlano(base({ place: 'casa_livre' }))).toBe('motor');
  for (const s of ['condicao', 'amamentacao', 'transtorno', 'menor18', 'gestacao'] as const) expect(caminhoDoPlano(base({ safety: [s] }))).toBe('motor');
  expect(caminhoDoPlano(base({ body: { age: 16, heightCm: 170, weightKg: 60 } }))).toBe('motor');
  expect(caminhoDoPlano(base({ body: { age: 60, heightCm: 170, weightKg: 70 } }))).toBe('motor');
  expect(caminhoDoPlano(base({ body: { age: 59, heightCm: 170, weightKg: 70 } }))).toBe('divisao');
 });
});

describe('semana da divisão com as atividades', () => {
 it('o jiu-jitsu fica no dia dele e os 4 treinos vão para dias livres', () => {
  const { week, sched } = semanaComAtividades(divisao('upper-lower-esporte'), { daysPerWeek: 4, activities: [{ kind: 'luta', days: [2] }, { kind: 'esporte', days: [5], label: 'Vôlei' }] });
  expect(sched[2]).toEqual({ k: 'bjj', gi: true });
  expect(sched[5]).toEqual({ k: 'esporte', label: 'Vôlei' });
  expect(week.filter(i => i !== null)).toHaveLength(4);
  expect(new Set(week.filter(i => i !== null))).toEqual(new Set([0, 1, 2, 3]));
  expect(week[2]).toBeNull();
  expect(week[5]).toBeNull();
 });
 it('mais dias do que a semana do JSON: repete os treinos na ordem (PPL em 6 dias)', () => {
  const { week } = semanaComAtividades(divisao('ppl'), { daysPerWeek: 6, activities: [] });
  expect(week.filter(i => i !== null)).toHaveLength(6);
  expect(week.filter(i => i === 2)).toHaveLength(2);
 });
 it('Full body com 3 dias usa 3 dias', () => {
  expect(semanaComAtividades(divisao('full-body'), { daysPerWeek: 3, activities: [] }).week.filter(i => i !== null)).toHaveLength(3);
 });
});

describe('evitar aparelho e dor', () => {
 it('evitar Leg press troca o leg press pela alternativa do JSON (Hack squat), com os mesmos números', () => {
  const div = divisao('upper-lower-esporte');
  const { draft, semTroca } = rascunhoDoPrimeiroAcesso(div, base(), ['leg_press']);
  const nomes = draft.days.flatMap(d => d.exercises.map(e => e.name));
  expect(nomes).not.toContain('Leg press');
  const la = draft.days[1].exercises[0];
  expect(la.name).toBe('Hack squat');
  expect(la.prescription).toEqual({ sets: [2, 2, 2], reps: ['8–12', '8–12', '8–12'] });
  expect(la.rir).toBe('2–3');
  expect(semTroca).toEqual([]);
 });
 it('sem alternativa possível, o exercício fica e a revisão avisa', () => {
  const { draft, semTroca } = rascunhoDoPrimeiroAcesso(divisao('upper-lower-esporte'), base(), ['polia']);
  expect(draft.days[0].exercises.map(e => e.name)).toContain('Tríceps francês no cabo');
  expect(semTroca).toContain('Tríceps francês no cabo');
  expect(draft.days[3].exercises.map(e => e.name)).not.toContain('Pallof press');
  expect(semTrocaTexto('Pallof press')).toBe('Não achei troca para Pallof press.');
 });
 it('nada a evitar: o rascunho fica igual', () => {
  const r = rascunhoDoPrimeiroAcesso(divisao('upper-lower'), base({ activities: [] }), []);
  expect(trocarEvitados(r.draft, new Set()).draft).toBe(r.draft);
 });
 it('nota das atividades', () => {
  expect(notaDasAtividades(['jiu-jitsu', 'vôlei'])).toBe('Jiu-jitsu e vôlei entram na semana e contam para a ofensiva.');
  expect(notaDasAtividades(['corrida'])).toBe('Corrida entra na semana e conta para a ofensiva.');
  expect(notaDasAtividades([])).toBeNull();
 });
});

describe('gravação pelo caminho da T1 (primeiroAcesso)', () => {
 it('grava a divisão com as atividades na semana, a data de início e as respostas inteiras', () => {
  const a = base({ activities: [{ kind: 'luta', days: [2] }], food: undefined });
  const { draft } = rascunhoDoPrimeiroAcesso(divisao('upper-lower-esporte'), a, []);
  const next = applyManualPlanToState(foundation(now), draft, { today, now, answers: a, dietRequested: true, primeiroAcesso: { start: '2026-12-07' } });
  expect(() => validateState(next)).not.toThrow();
  expect(next.settings.sched[2]).toEqual({ k: 'bjj', gi: true });
  expect(next.settings.sched.filter(d => d.k === 'gym')).toHaveLength(4);
  expect(next.settings.start).toBe('2026-12-07');
  expect(next.settings.startConfirmed).toBe(true);
  expect(next.settings.onboarding?.answers.activities).toEqual([{ kind: 'luta', days: [2] }]);
  expect(next.settings.onboarding?.answers.daysPerWeek).toBe(4);
  // Idade, altura e peso vão para o perfil, como no caminho do motor (sexo não).
  expect(next.settings.profile).toMatchObject({ age: a.body!.age, heightCm: a.body!.heightCm, weightKg: a.body!.weightKg });
  expect(JSON.stringify(next.settings)).not.toContain('"sex"');
  const plan = next.catalog.plan;
  expect(plan.order.map(id => plan.sess[id].name)).toEqual(['Upper A', 'Lower A', 'Upper B', 'Lower B']);
  expect(plan.ex[plan.sess[plan.order[0]].ex[0]].n).toBe('Supino reto');
  expect(next.settings.dietTargets).not.toEqual(foundation(now).settings.dietTargets);
 });
});

describe('calorias do Plano pronto = Início e Dieta (T3.1; um número só desde a T5.1)', () => {
 it('o cartão mostra a meta do dia de academia, igual à do Início e da Dieta em cada dia de academia', () => {
  const a = base({ activities: [{ kind: 'luta', days: [2] }, { kind: 'esporte', days: [5], label: 'Vôlei' }] });
  const preview = buildOnboardingPreview(a, foundation(now).catalog.plan.ex);
  if (preview.diet.kind !== 'targets') throw new Error('sem metas');
  const { draft, sched } = rascunhoDoPrimeiroAcesso(divisao('upper-lower-esporte'), a, []);
  const cartao = caloriasDoPlano(preview.diet.targets.days, sched, id => draft.days[Number(id)]?.name);
  const next = applyManualPlanToState(foundation(now), draft, { today, now, answers: a, dietRequested: true, primeiroAcesso: { start: '2026-12-07' } });
  // Antes da T3.1 o cartão usava o maior valor da semana (o dia de jiu-jitsu). Desde a T5.1 é um número só, nunca faixa,
  // e a semana com jiu-jitsu, vôlei e descanso tem outras metas: o cartão diz "Varia por dia: veja em Metas".
  const jiu = preview.diet.targets.days.jiujitsu.kcal;
  expect(cartao.kcal).toBeLessThan(jiu);
  expect(cartao.kcal).toBe(preview.diet.targets.days.academia.kcal);
  expect(cartao.variaPorDia).toBe(true);
  // Domingo antes do início, segunda a sábado: todo dia de academia mostra o número do cartão no Início e na Dieta.
  let vistos = 0;
  for (const d of ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']) {
   const tipo = dayTypeFor(next, d);
   if (tipo !== 'academia') continue;
   vistos++;
   expect(dayTargetFor(tipo, d, next.settings).kcal).toBe(cartao.kcal);
  }
  expect(vistos).toBeGreaterThanOrEqual(2);
 });
 it('treino de perna com meta maior que a de academia: um número só (academia) e "varia por dia"; tudo igual: "todos os dias"', () => {
  const sched = [{ k: 'gym', s: '0' }, { k: 'gym', s: '1' }, { k: 'rest' }, { k: 'rest' }, { k: 'rest' }, { k: 'rest' }, { k: 'rest' }];
  const nomes = ['Upper A', 'Lower A'];
  const dias = { perna: { kcal: 2250 }, academia: { kcal: 2200 }, jiujitsu: { kcal: 2300 }, volei: { kcal: 2250 }, descanso: { kcal: 2000 } };
  expect(caloriasDoPlano(dias, sched, id => nomes[Number(id)])).toEqual({ kcal: 2200, variaPorDia: true });
  const iguais = { perna: { kcal: 2000 }, academia: { kcal: 2000 }, jiujitsu: { kcal: 2000 }, volei: { kcal: 2000 }, descanso: { kcal: 2000 } };
  expect(caloriasDoPlano(iguais, sched, id => nomes[Number(id)])).toEqual({ kcal: 2000, variaPorDia: false });
 });
});

describe('respostas da tela', () => {
 it('altura em metros vira centímetros; o resto passa pelas validações de hoje', () => {
  expect(centimetros('1,78')).toBe('178');
  expect(centimetros('178')).toBe('178');
  expect(centimetros('')).toBe('');
  const r = respostasIniciais(false, null);
  Object.assign(r, { goal: 'recomp', experience: 'intermediario', daysPerWeek: 4, duration: 'medio', place: 'academia', idade: '27', peso: '71,2', altura: '1,78', sex: 'm', safety: ['nenhum'], activities: [{ kind: 'luta', days: [2] }] });
  const v = validateOnboardingAnswers(paraAnswers(r));
  expect(v.ok).toBe(true);
  if (v.ok) { expect(v.value.body).toMatchObject({ age: 27, heightCm: 178, weightKg: 71.2 }); expect(v.value.food?.dedication).toBe('cardapio'); }
  r.semDieta = true;
  const sem = validateOnboardingAnswers(paraAnswers(r));
  expect(sem.ok && sem.value.food).toBeFalsy();
 });
});
