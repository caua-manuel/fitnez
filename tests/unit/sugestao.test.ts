import { describe, expect, it } from 'vitest';
import { adiadoTexto, motivoDaSugestao, sugerirTreino, treinoDeHoje } from '../../src/domain/sugestao';
import type { DayRecord, Payload, Plan, StateV3 } from '../../src/application/repository';

// Issue #24: "E hoje?" sugere o treino do plano concluído há mais tempo, com a regra de pernas que já existe (ADR 012).
// Semana de 07/12 (segunda) a 13/12/2026. Rotina: seg Upper A, ter Lower, qua livre, qui Upper B, sex Lower B, fim de semana livre.
const ex = (g: string) => ({ n: g, s: [3, 3, 3], r: ['8', '8', '8'], m: 'kg', g });
const plan = {
 ex: { supino: ex('peito'), remada: ex('costas'), rosca: ex('biceps'), agacha: ex('quadriceps'), stiff: ex('posterior-gluteos'), pant: ex('panturrilha') },
 sess: { UA: { name: 'Upper A', ex: ['supino', 'remada'] }, LA: { name: 'Lower', ex: ['agacha', 'stiff'] }, UB: { name: 'Upper B', ex: ['remada', 'rosca'] }, LB: { name: 'Lower B', ex: ['stiff', 'pant'] }, FB: { name: 'Full body', ex: ['supino', 'remada', 'agacha'] }, X: { name: 'Extra', ex: ['rosca'] } },
 order: ['UA', 'LA', 'UB', 'LB', 'X'],
} as unknown as Plan;
const gym = (s: string) => ({ k: 'gym', s }), livre = { k: 'rest' };
const sched: Payload[] = [gym('UA'), gym('LA'), livre, gym('UB'), gym('LB'), livre, livre];
const w = (id: string, status: 'done' | 'partial' = 'done'): DayRecord => ({ workouts: { [id]: { sessionId: id, startedAt: 1, status, sets: 3, volume: 1 } } });
const passada = { '2026-11-30': w('UA'), '2026-12-01': w('LA'), '2026-12-03': w('UB'), '2026-12-04': w('LB') };
const sugerir = (days: Record<string, DayRecord>, today: string, s = sched, extra = {}) => sugerirTreino({ plan, sched: s, days, today, inicio: '2026-11-30', ...extra });

describe('E hoje? o treino parado há mais tempo', () => {
 it('semana em dia: a sugestão é a da rotina', () => {
  expect(sugerir(passada, '2026-12-07')).toEqual({ tipo: 'treino', id: 'UA', dias: 7, adiado: null });
  expect(sugerir({ ...passada, '2026-12-07': w('UA') }, '2026-12-08')).toMatchObject({ tipo: 'treino', id: 'LA', dias: 7 });
 });
 it('faltou na terça: na quarta livre o Lower volta como sugestão', () => {
  expect(sugerir({ ...passada, '2026-12-07': w('UA') }, '2026-12-09')).toEqual({ tipo: 'treino', id: 'LA', dias: 8, adiado: null });
 });
 it('faltou na terça e na quarta: na quinta o Lower vem antes do Upper B', () => {
  expect(sugerir({ ...passada, '2026-12-07': w('UA') }, '2026-12-10')).toMatchObject({ tipo: 'treino', id: 'LA', dias: 9 });
 });
 it('treino só aberto não conta como feito', () => {
  expect(sugerir({ ...passada, '2026-12-07': w('UA'), '2026-12-08': w('LA', 'partial') }, '2026-12-09')).toMatchObject({ id: 'LA', dias: 8 });
 });
 it('sem histórico: o da rotina de hoje; em dia sem academia, a ordem do plano', () => {
  expect(sugerir({}, '2026-12-08')).toEqual({ tipo: 'treino', id: 'LA', dias: null, adiado: null });
  expect(sugerir({}, '2026-12-09')).toMatchObject({ tipo: 'treino', id: 'UA', dias: null });
 });
 it('treino fora da rotina (extra ou opcional) nunca é sugerido', () => {
  for (const d of ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11']) expect(sugerir(passada, d)).not.toMatchObject({ id: 'X' });
 });
});

describe('descanso', () => {
 it('dia livre com a semana em dia é descanso', () => {
  expect(sugerir({ ...passada, '2026-12-07': w('UA'), '2026-12-08': w('LA') }, '2026-12-09')).toEqual({ tipo: 'descanso' });
 });
 it('nunca passa do número de treinos do plano na semana', () => {
  const tudo = { ...passada, '2026-12-07': w('UA'), '2026-12-08': w('LA'), '2026-12-09': w('UB'), '2026-12-10': w('LB') };
  expect(sugerir(tudo, '2026-12-11')).toEqual({ tipo: 'descanso' });
 });
 it('com 5 atividades na semana, não sugere mais', () => {
  const a = (k: string): DayRecord => ({ acts: { [k]: true } });
  expect(sugerir({ ...passada, '2026-12-07': a('bjj'), '2026-12-08': a('volei'), '2026-12-09': a('bjj'), '2026-12-10': a('volei'), '2026-12-11': a('bjj') }, '2026-12-12')).toEqual({ tipo: 'descanso' });
 });
 it('plano começado na quinta: a segunda e a terça não ficaram para trás', () => {
  expect(sugerir({ '2026-12-10': w('UB'), '2026-12-11': w('LB') }, '2026-12-12', sched, { inicio: '2026-12-10' })).toEqual({ tipo: 'descanso' });
 });
});

describe('regra de pernas (a mesma do ADR 012)', () => {
 it('ontem teve pernas: o próximo treino de pernas espera, e o app diz qual', () => {
  const days = { '2026-11-30': w('UA'), '2026-12-03': w('UB'), '2026-12-04': w('LB'), '2026-12-07': w('LB') };
  expect(sugerir(days, '2026-12-08')).toMatchObject({ tipo: 'treino', id: 'UA', adiado: { id: 'LA', por: 'ontem' } });
 });
 it('véspera de atividade da rotina: pernas esperam', () => {
  const comJiu = [gym('UA'), gym('LA'), { k: 'bjj' }, gym('UB'), livre, livre, livre];
  expect(sugerir({ '2026-11-30': w('UA'), '2026-12-03': w('UB') }, '2026-12-08', comJiu)).toMatchObject({ id: 'UA', adiado: { id: 'LA', por: 'amanha' } });
 });
 it('`amanha` informado vale no lugar da rotina', () => {
  const comJiu = [gym('UA'), gym('LA'), { k: 'bjj' }, gym('UB'), livre, livre, livre];
  expect(sugerir({ '2026-11-30': w('UA') }, '2026-12-08', comJiu, { amanha: false })).toMatchObject({ id: 'LA', adiado: null });
  expect(sugerir({ '2026-11-30': w('UA') }, '2026-12-08', sched, { amanha: true })).not.toMatchObject({ id: 'LA' });
 });
 it('corpo inteiro não vai no dia seguinte a pernas, mas pode na véspera de atividade', () => {
  const so = [gym('FB'), gym('FB'), { k: 'bjj' }, livre, livre, livre, livre];
  expect(sugerir({}, '2026-12-08', so)).toMatchObject({ tipo: 'treino', id: 'FB' });
  expect(sugerir({ '2026-12-07': w('FB') }, '2026-12-08', so)).toEqual({ tipo: 'pernas', adiado: { id: 'FB', por: 'ontem' } });
 });
});

describe('textos', () => {
 it('motivo', () => { expect([motivoDaSugestao(null), motivoDaSugestao(1), motivoDaSugestao(8)]).toEqual(['Ainda não feito neste plano.', 'Último: ontem.', 'Parado há 8 dias.']); });
 it('o que ficou para outro dia', () => {
  expect(adiadoTexto(plan, { id: 'LA', por: 'amanha' })).toBe('Lower fica para outro dia: amanhã tem atividade.');
  expect(adiadoTexto(plan, { id: 'LA', por: 'ontem' })).toBe('Lower fica para outro dia: ontem teve pernas.');
 });
});

describe('sem treinos', () => {
 it('plano vazio', () => { expect(sugerirTreino({ plan: { ...plan, sess: {}, order: [] }, sched: [livre], days: {}, today: '2026-12-07', inicio: '2026-11-30' })).toEqual({ tipo: 'sem-treinos' }); });
});

describe('treino de hoje, a mesma resposta em todas as telas', () => {
 const estado = (days: Record<string, DayRecord>, s = sched) => ({ catalog: { plan }, settings: { start: '2026-11-30', startConfirmed: true, sched: s }, history: { days } }) as unknown as StateV3;
 it('aberto vence feito, feito vence sugestão, dia de esporte não tem treino', () => {
  expect(treinoDeHoje(estado(passada), '2026-12-07')).toBe('UA');
  expect(treinoDeHoje(estado({ ...passada, '2026-12-07': w('UB', 'partial') }), '2026-12-07')).toBe('UB');
  expect(treinoDeHoje(estado({ ...passada, '2026-12-07': w('LA') }), '2026-12-07')).toBe('LA');
  expect(treinoDeHoje(estado(passada, [{ k: 'bjj' }, ...sched.slice(1)]), '2026-12-07')).toBeNull();
 });
});
