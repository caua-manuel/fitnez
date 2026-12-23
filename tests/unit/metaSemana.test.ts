import { describe, expect, it } from 'vitest';
import { aplicarSemana } from '../../src/application/comecarSemana';
import { foundation } from '../../src/data/migration';
import { decode } from '../../src/data/migration';
import { TROCA_DE_REGRA, semanasAlcancadas } from '../../src/domain/frango';
import { academiaMarcada, desmarcarAcademia, marcarTreinoFeito, opcoesDeEsporte } from '../../src/domain/marcarAtividade';
import { comecarSemana, erroNaSemana, metaEm, mudarMeta, semPlanoMontado } from '../../src/domain/metaSemana';
import { opcoesDeAmanha } from '../../src/domain/respostaDoDia';
import { sugestaoDeHoje, treinoDeHoje } from '../../src/domain/sugestao';
import type { DayRecord } from '../../src/application/repository';

// Issue #34 (ADR 028): meta e atividades de cada pessoa, e o app usável sem plano.
const TER = '2026-12-22', SEG = '2026-12-21';

describe('meta por semana', () => {
 it('sem configuração é 5; mudar vale desta semana em diante', () => {
  expect(metaEm(undefined, SEG)).toBe(5);
  const c = mudarMeta(undefined, TER, 3);
  expect([metaEm(c, '2026-12-14'), metaEm(c, SEG), metaEm(c, '2027-03-01')]).toEqual([5, 3, 3]);
  const d = mudarMeta(c, '2027-01-06', 6);
  expect([metaEm(d, SEG), metaEm(d, '2027-01-04')]).toEqual([3, 6]);
  expect(mudarMeta(d, '2027-01-07', 9).metas.at(-1)).toEqual({ de: '2027-01-04', n: 7 }); // mesma semana troca; fica entre 1 e 7
 });
 it('mudar a meta não altera semanas passadas do Frango', () => {
  const dias = (seg: string, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [new Date(Date.parse(seg) + i * 86400000).toISOString().slice(0, 10), { acts: { bjj: true } } as DayRecord]));
  const days = { ...dias('2027-01-04', 3), ...dias('2027-01-11', 3) };
  const conta = (c: ReturnType<typeof mudarMeta>) => semanasAlcancadas({ days, sched: [], start: TROCA_DE_REGRA, today: '2027-01-17', meta: s => metaEm(c, s) });
  const tres = comecarSemana('2027-01-04', ['bjj'], 3);
  expect(conta(tres)).toHaveLength(2);
  expect(conta(mudarMeta(tres, '2027-01-11', 6))).toEqual(['2027-01-04']);
 });
});

describe('atividades escolhidas', () => {
 it('só as escolhidas aparecem; as da rotina continuam', () => {
  const c = comecarSemana(TER, ['academia', 'esporte'], 3, 'Corrida');
  expect(opcoesDeEsporte([], c)).toEqual([{ key: 'esporte', nome: 'Corrida' }]);
  expect(opcoesDeAmanha([], c).map(o => o.nome)).toEqual(['Academia', 'Corrida', 'Não']);
  expect(opcoesDeAmanha([], comecarSemana(TER, ['bjj'], 2)).map(o => o.nome)).toEqual(['Jiu-jitsu', 'Não']);
  expect(opcoesDeEsporte([{ k: 'volei' }], c).map(o => o.key)).toEqual(['volei', 'esporte']);
 });
 it('"Academia" sem plano é um treino livre feito; desmarcar não apaga treino de verdade', () => {
  const rec = marcarTreinoFeito(undefined, 'livre', 1);
  expect(academiaMarcada(rec)).toBe(true);
  expect(desmarcarAcademia(rec)).toEqual({});
  const outro = marcarTreinoFeito({ workouts: { UA: { sessionId: 'UA', startedAt: 1, status: 'done', sets: 3, volume: 9 } } }, 'livre', 2);
  expect(desmarcarAcademia(outro).workouts).toEqual({ UA: { sessionId: 'UA', startedAt: 1, status: 'done', sets: 3, volume: 9 } });
  expect(academiaMarcada({ workouts: { livre: { sessionId: 'livre', startedAt: 1, status: 'done', sets: 4, volume: 9 } } })).toBe(false);
 });
});

describe('começar sem plano', () => {
 const novo = () => aplicarSemana(foundation(Date.parse(`${TER}T12:00:00Z`)), { today: TER, atividades: ['academia', 'bjj'], meta: 4 });
 it('tira os treinos de exemplo e a rotina; o catálogo de exercícios fica', () => {
  const s = novo();
  expect([s.catalog.plan.order, Object.keys(s.catalog.plan.sess), s.settings.sched.map(d => d.k)]).toEqual([[], [], Array(7).fill('rest')]);
  expect(Object.keys(s.catalog.plan.ex).length).toBeGreaterThan(20);
  expect(semPlanoMontado(s.settings)).toBe(true);
  expect(sugestaoDeHoje(s, TER)).toEqual({ tipo: 'sem-treinos' });
  expect(treinoDeHoje(s, TER)).toBeNull();
 });
 it('quem já usa o app não é "sem plano"', () => { expect(semPlanoMontado({ startConfirmed: true })).toBe(false); expect(semPlanoMontado({ startConfirmed: false })).toBe(false); });
 it('backup: vai e volta; antigo sem o campo importa; valor estranho é recusado', () => {
  const texto = (semana?: unknown) => { const s = novo(); if (semana === null) delete s.settings.semana; else if (semana) s.settings.semana = semana as never; return JSON.stringify({ v: 3, app: 'treino12', exportedAt: 1, state: s }); };
  expect(decode(texto(), 2).state.settings.semana).toEqual({ metas: [{ de: SEG, n: 4 }], atividades: ['academia', 'bjj'] });
  expect(decode(texto(null), 2).state.settings.semana).toBeUndefined();
  for (const ruim of [{ metas: [], atividades: [] }, { metas: [{ de: TER, n: 4 }], atividades: [] }, { metas: [{ de: SEG, n: 9 }], atividades: [] }, { metas: [{ de: SEG, n: 4 }], atividades: ['natacao'] }, { metas: [{ de: SEG, n: 4 }], atividades: [], esporte: 5 }]) {
   expect(erroNaSemana(ruim)).not.toBeNull(); expect(() => decode(texto(ruim), 2)).toThrow();
  }
 });
});
