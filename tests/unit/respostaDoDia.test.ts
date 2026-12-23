import { describe, expect, it } from 'vitest';
import { combinar, combinadoPara, diaFechado, opcoesDeAmanha, responder } from '../../src/domain/respostaDoDia';
import { atividadesDoDia } from '../../src/domain/semanaAtividades';
import { sugestaoDeHoje, treinoDeHoje } from '../../src/domain/sugestao';
import { foundation } from '../../src/data/migration';
import { decode } from '../../src/data/migration';
import type { DayRecord, StateV3 } from '../../src/application/repository';

// Issue #25 (ADR 026): "Hoje não" e "Amanhã". A escolha de amanhã fica no registro de hoje, então não existe dia no futuro.
const HOJE = '2026-12-08', ONTEM = '2026-12-07'; // terça e segunda

describe('Hoje não', () => {
 it('fecha o dia; tocar de novo reabre; nada conta como treino', () => {
  const nao = responder(undefined, 'nao');
  expect(nao).toEqual({ resp: 'nao' });
  expect(diaFechado({ [HOJE]: nao }, HOJE)).toBe(true);
  expect(atividadesDoDia(nao)).toEqual([]);
  const reaberto = responder(nao, 'vou');
  expect(diaFechado({ [HOJE]: reaberto }, HOJE)).toBe(false);
 });
 it('fazer alguma coisa depois de "hoje não" vale mais do que a resposta', () => {
  expect(diaFechado({ [HOJE]: { resp: 'nao', acts: { volei: true } } }, HOJE)).toBe(false);
  expect(diaFechado({ [HOJE]: { resp: 'nao', workouts: { UA: { sessionId: 'UA', startedAt: 1, status: 'partial', sets: 1, volume: 1 } } } }, HOJE)).toBe(false);
 });
});

describe('Amanhã', () => {
 it('a escolha aparece no dia seguinte, e só nele', () => {
  const days = { [ONTEM]: combinar(undefined, 'bjj') };
  expect(combinadoPara(days, HOJE)).toBe('bjj');
  expect(combinadoPara(days, '2026-12-09')).toBeNull();
 });
 it('tocar de novo desfaz a escolha', () => {
  expect(combinar(combinar(undefined, 'volei'), 'volei')).toEqual({});
  expect(combinar({ amanha: 'volei' }, 'nao')).toEqual({ amanha: 'nao' });
 });
 it('"não" combinado na véspera já fecha o dia, e dá para reabrir', () => {
  const days: Record<string, DayRecord> = { [ONTEM]: { amanha: 'nao' } };
  expect(diaFechado(days, HOJE)).toBe(true);
  expect(diaFechado({ ...days, [HOJE]: responder(undefined, 'vou') }, HOJE)).toBe(false);
 });
 it('opções: academia, os esportes da pessoa e não', () => {
  expect(opcoesDeAmanha([{ k: 'esporte', label: 'Corrida' }]).map(o => o.nome)).toEqual(['Academia', 'Jiu-jitsu', 'Vôlei', 'Corrida', 'Não']);
 });
});

describe('a escolha muda a sugestão', () => {
 const base = () => { const s = foundation(Date.UTC(2026, 11, 7, 12)); s.settings.start = ONTEM; s.settings.startConfirmed = true; return s; };
 const com = (days: Record<string, DayRecord>, muda: (s: StateV3) => void = () => undefined) => { const s = base(); s.history.days = days; muda(s); return s; };
 it('esporte combinado: hoje não tem treino de academia sugerido', () => {
  expect(treinoDeHoje(com({}), HOJE)).not.toBeNull();
  expect(treinoDeHoje(com({ [ONTEM]: { amanha: 'bjj' } }), HOJE)).toBeNull();
 });
 it('academia combinada vale em dia livre e em dia de esporte da rotina', () => {
  for (const k of ['rest', 'bjj']) {
   const s = com({ [ONTEM]: { amanha: 'academia' } }, x => { x.settings.sched[1] = { k }; });
   expect(sugestaoDeHoje(s, HOJE).tipo).toBe('treino');
   expect(treinoDeHoje(s, HOJE)).not.toBeNull();
  }
 });
 it('"hoje não" tira o treino de hoje das outras telas', () => {
  expect(treinoDeHoje(com({ [HOJE]: { resp: 'nao' } }), HOJE)).toBeNull();
 });
 it('atividade combinada para amanhã segura o treino de pernas de hoje; "amanhã não" libera', () => {
  const s = (amanha: DayRecord['amanha']) => com({ [HOJE]: { amanha } }, x => { x.settings.sched[2] = { k: amanha === 'nao' ? 'volei' : 'rest' }; });
  expect(sugestaoDeHoje(s('volei'), HOJE)).toMatchObject({ adiado: { por: 'amanha' } });
  expect(sugestaoDeHoje(s('nao'), HOJE)).toMatchObject({ adiado: null });
 });
});

describe('backup', () => {
 const texto = (day: unknown) => { const s = foundation(Date.UTC(2026, 11, 7, 12)); s.history.days[HOJE] = day as DayRecord; return JSON.stringify({ v: 3, app: 'treino12', exportedAt: 1, state: s }); };
 it('novo: ida e volta sem perda; antigo, sem os campos, importa', () => {
  expect(decode(texto({ resp: 'nao', amanha: 'bjj' }), 2).state.history.days[HOJE]).toEqual({ resp: 'nao', amanha: 'bjj' });
  expect(decode(texto({ acts: { bjj: true } }), 2).state.history.days[HOJE]).toEqual({ acts: { bjj: true } });
 });
 it('valor desconhecido é recusado', () => {
  expect(() => decode(texto({ resp: 'talvez' }), 2)).toThrow();
  expect(() => decode(texto({ amanha: 'futebol' }), 2)).toThrow();
 });
});
