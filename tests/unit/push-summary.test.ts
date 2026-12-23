import { describe, expect, it } from 'vitest';
import { foundation } from '../../src/data/migration';
import { DIAS_DE_TEXTO, buildPushSummary, pausaDoTreino, textoDaComida, textoDaSemana, textoDoTreino } from '../../src/domain/pushSummary';
import type { DayRecord, StateV3 } from '../../src/application/repository';

// Issue #32: textos específicos, montados no aparelho. Rotina de fábrica: seg jiu, ter Lower, qua Upper A, qui jiu, sex Upper B, sáb vôlei, dom livre.
const SEG = '2026-12-07', TER = '2026-12-08', QUA = '2026-12-09', DOM = '2026-12-13';
const feito = (id: string): DayRecord => ({ workouts: { [id]: { sessionId: id, startedAt: 1, status: 'done', sets: 3, volume: 1 } } });
const antes = { '2026-12-01': feito('LW'), '2026-12-02': feito('UA'), '2026-12-04': feito('UB') };
const estado = (days: Record<string, DayRecord> = antes): StateV3 => { const s = foundation(Date.parse(`${SEG}T12:00:00Z`)); s.settings.start = '2026-11-30'; s.settings.startConfirmed = true; s.history.days = days; return s; };

describe('treino', () => {
 it('de manhã fala de hoje, com o treino e o motivo', () => {
  expect(textoDoTreino(estado(), TER, '10:00')).toBe('Lower está parado há 7 dias. A lista já está pronta.');
  expect(textoDoTreino(estado(), SEG, '10:00')).toBe('Hoje tem jiu-jitsu. Bom treino.');
  expect(textoDoTreino(estado({}), TER, '10:00')).toBe('Lower é o próximo do seu plano. A lista já está pronta.');
 });
 it('de noite fala de amanhã, e o combinado vale', () => {
  expect(textoDoTreino(estado(), SEG, '21:00')).toBe('Amanhã: Lower, que está parado há 7 dias. Combinado?');
  expect(textoDoTreino(estado({ ...antes, [SEG]: { amanha: 'volei' } }), SEG, '21:00')).toBe('Amanhã tem vôlei. Combinado?');
  expect(textoDoTreino(estado({ ...antes, [SEG]: { amanha: 'nao' } }), TER, '10:00')).toBe('Hoje ficou livre, como você combinou.');
 });
});

describe('comida e semana', () => {
 it('as opções da refeição daquela hora, pelo nome do prato', () => {
  expect(textoDaComida(estado(), TER, '11:30')).toEqual({ meal: 'almoco', body: 'Almoço: arroz, feijão e frango, macarrão com carne moída ou arroz, feijão, bife e batata-doce?' });
  expect(textoDaComida(estado({ [TER]: { diet: { eaten: { almoco: true } } } }), TER, '11:30').meal).toBe('lanche');
 });
 it('domingo: o que foi feito e o primeiro da próxima', () => {
  expect(textoDaSemana(estado({ ...antes, [SEG]: { acts: { bjj: true } }, [TER]: feito('LW'), [QUA]: feito('UA'), '2026-12-12': { acts: { volei: true } } }), DOM)).toBe('Sua semana: 2 academias, 1 jiu-jitsu e 1 vôlei. Upper B é o primeiro da próxima.');
  expect(textoDaSemana(estado({}), DOM)).toMatch(/^Segunda começa outra semana\./);
 });
});

describe('resumo guardado', () => {
 it('duas semanas de textos, só dos lembretes ligados, sem cobrança e curtos', () => {
  const s = buildPushSummary(estado(), SEG, { treino: '10:00', dieta: '11:30', semana: '19:00' });
  expect(Object.keys(s.treino)).toHaveLength(DIAS_DE_TEXTO);
  expect(Object.keys(s.semana)).toEqual([DOM, '2026-12-20']);
  const textos = [...Object.values(s.treino), ...Object.values(s.dieta).map(d => d.body), ...Object.values(s.semana)];
  for (const t of textos) { expect(t).not.toMatch(/falta|ainda não|perd|não treinou|deveria|kcal/i); expect(t.length).toBeLessThanOrEqual(180); }
  expect(buildPushSummary(estado(), SEG, { dieta: '11:30' })).toMatchObject({ treino: {}, semana: {} });
 });
});

describe('quando o aviso de treino fica quieto', () => {
 it('de manhã: depois de "fiz" ou "hoje não"; com "amanhã não", até amanhã', () => {
  expect(pausaDoTreino(estado(), TER, '10:00')).toBeUndefined();
  expect(pausaDoTreino(estado({ [TER]: { resp: 'nao' } }), TER, '10:00')).toBe(TER);
  expect(pausaDoTreino(estado({ [TER]: { acts: { bjj: true } } }), TER, '10:00')).toBe(TER);
  expect(pausaDoTreino(estado({ [TER]: { amanha: 'nao' } }), TER, '10:00')).toBe(QUA);
  expect(pausaDoTreino(estado({ [TER]: { resp: 'vou' } }), TER, '10:00')).toBeUndefined();
 });
 it('de noite: só quando amanhã já foi combinado', () => {
  expect(pausaDoTreino(estado({ [TER]: { resp: 'nao' } }), TER, '21:00')).toBeUndefined();
  expect(pausaDoTreino(estado({ [TER]: { amanha: 'bjj' } }), TER, '21:00')).toBe(TER);
 });
 it('sem lembrete de treino, nada a pausar', () => { expect(pausaDoTreino(estado({ [TER]: { resp: 'nao' } }), TER, undefined)).toBeUndefined(); });
});
