import { describe, expect, it } from 'vitest';
import { semanaDeAtividades } from '../../src/domain/semanaAtividades';
import { gravarInicio, inicioQueConta, primeiroDiaDoPlano } from '../../src/domain/planStart';
import type { DayRecord } from '../../src/application/repository';
import { foundation } from '../../src/data/migration';
import { validateState } from '../../src/data/validation';

// T5.5, item 1: dias antes do início do plano não são faltas. Semana de 07/12 (segunda) a 13/12/2026 (domingo).
// As semanas do plano contam da segunda (`start`); o primeiro dia real fica em `firstDay`.
const feito: DayRecord = { workout: { sessionId: 'A', status: 'done', startedAt: 1, sets: 1, volume: 1 } } as DayRecord;

/** Primeiro acesso em `hoje`, com o plano começando nesta semana (a segunda gravada como `start`). */
function comecarEm(hoje: string) {
 const settings: { start: string; startConfirmed?: boolean; firstDay?: string } = { start: '2026-12-07', startConfirmed: false };
 gravarInicio(settings, '2026-12-07', hoje);
 return settings;
}

describe('T5.5: dias antes do início do plano', () => {
 it('começo na terça: grava a segunda como início e a terça como primeiro dia', () => {
  const s = comecarEm('2026-12-08');
  expect(s).toEqual({ start: '2026-12-07', startConfirmed: true, firstDay: '2026-12-08' });
  });

 it('os dias antes do início não aparecem como falta: a semana só mostra o que foi feito (ADR 024)', () => {
  for (const dia of ['2026-12-08', '2026-12-12', '2026-12-13']) {
   const s = comecarEm(dia);
   expect(s.firstDay).toBe(dia);
   expect(semanaDeAtividades({ days: {}, today: dia })).toMatchObject({ dias: [], feitos: 0 });
   expect(semanaDeAtividades({ days: { [dia]: feito }, today: dia }).dias).toEqual([{ day: dia, atividades: ['academia'] }]);
  }
 });

 it('o primeiro dia só vale na semana de start; reconfirmar o mesmo início não o muda', () => {
  const s = comecarEm('2026-12-08');
  gravarInicio(s, '2026-12-07', '2026-12-11');
  expect(s.firstDay).toBe('2026-12-08');
  gravarInicio(s, '2026-12-14', '2026-12-11');
  expect(s).toEqual({ start: '2026-12-14', startConfirmed: true });
  expect(primeiroDiaDoPlano({ start: '2026-12-14', firstDay: '2026-12-08' })).toBe('2026-12-14');
  expect(primeiroDiaDoPlano({ start: '2026-12-07', firstDay: '2026-12-09' })).toBe('2026-12-09');
 });

 it('backup: firstDay é opcional (backup antigo sem ele vale e conta da segunda, como antes) e precisa ser uma data', () => {
  const antigo = foundation(Date.UTC(2026, 11, 8, 12));
  antigo.settings.start = '2026-12-07'; antigo.settings.startConfirmed = true;
  expect(() => validateState(structuredClone(antigo))).not.toThrow();
  expect(inicioQueConta(antigo.settings, '2026-12-08')).toBe('2026-12-07');
  const novo = structuredClone(antigo); novo.settings.firstDay = '2026-12-08';
  expect(() => validateState(structuredClone(novo))).not.toThrow();
  expect(inicioQueConta(novo.settings, '2026-12-08')).toBe('2026-12-08');
  const ruim = structuredClone(antigo) as { settings: Record<string, unknown> }; ruim.settings.firstDay = '08/12/2026';
  expect(() => validateState(ruim)).toThrow();
 });
});
