import { describe, expect, it } from 'vitest';
import { ofensiva } from '../../src/domain/ofensiva';
import { gravarInicio, inicioQueConta, primeiroDiaDoPlano } from '../../src/domain/planStart';
import { weekStrip } from '../../src/features/inicio/semana';
import type { DayRecord, Plan } from '../../src/application/repository';
import { foundation } from '../../src/data/migration';
import { validateState } from '../../src/data/validation';

// T5.5, item 1: dias antes do início do plano não são faltas. Semana de 07/12 (segunda) a 13/12/2026 (domingo).
// As semanas do plano contam da segunda (`start`); o primeiro dia real fica em `firstDay`.
const gym = { k: 'gym', s: 'A' };
const sched = [gym, gym, { k: 'rest' }, gym, { k: 'rest' }, gym, gym];
const feito: DayRecord = { workout: { sessionId: 'A', status: 'done', startedAt: 1, sets: 1, volume: 1 } } as DayRecord;
const plan = { sess: { A: { name: 'Treino A', ex: [] } }, order: ['A'], ex: {} } as unknown as Plan;

/** Primeiro acesso em `hoje`, com o plano começando nesta semana (a segunda gravada como `start`). */
function comecarEm(hoje: string) {
 const settings: { start: string; startConfirmed?: boolean; firstDay?: string } = { start: '2026-12-07', startConfirmed: false };
 gravarInicio(settings, '2026-12-07', hoje);
 return settings;
}
const ofensivaEm = (settings: ReturnType<typeof comecarEm>, today: string, days: Record<string, DayRecord> = {}) =>
 ofensiva({ days, sched, start: inicioQueConta(settings, today), today });

describe('T5.5: dias antes do início do plano', () => {
 it('começo na terça: a segunda fica neutra e o escudo da semana continua', () => {
  const s = comecarEm('2026-12-08');
  expect(s).toEqual({ start: '2026-12-07', startConfirmed: true, firstDay: '2026-12-08' });
  const r = ofensivaEm(s, '2026-12-08');
  expect(r.semana).toEqual(['livre', 'hoje', 'livre', 'planejado', 'livre', 'planejado', 'planejado']);
  expect(r.escudoDisponivel).toBe(true);
  expect(r.atual).toBe(0);
 });

 it('começo na terça: dois dias depois, só a terça real gasta o escudo; a segunda segue neutra', () => {
  const r = ofensivaEm(comecarEm('2026-12-08'), '2026-12-10');
  expect(r.semana.slice(0, 4)).toEqual(['livre', 'protegido', 'livre', 'hoje']);
  expect(r.escudoDisponivel).toBe(false);
 });

 it('começo no sábado: segunda, terça e quinta ficam neutras, sem gastar escudo', () => {
  const s = comecarEm('2026-12-12');
  expect(s.firstDay).toBe('2026-12-12');
  const r = ofensivaEm(s, '2026-12-12', { '2026-12-12': feito });
  expect(r.semana).toEqual(['livre', 'livre', 'livre', 'livre', 'livre', 'feito', 'planejado']);
  expect(r).toMatchObject({ atual: 1, escudoDisponivel: true, hojeConta: true });
 });

 it('começo no domingo: a semana inteira antes fica neutra', () => {
  const s = comecarEm('2026-12-13');
  const r = ofensivaEm(s, '2026-12-13');
  expect(r.semana).toEqual(['livre', 'livre', 'livre', 'livre', 'livre', 'livre', 'hoje']);
  expect(r.escudoDisponivel).toBe(true);
 });

 it('na semana seguinte, as faltas contam normalmente', () => {
  const r = ofensivaEm(comecarEm('2026-12-08'), '2026-12-16');
  expect(r.semana.slice(0, 3)).toEqual(['protegido', 'perdido', 'livre']); // quarta 16/12 é descanso
 });

 it('Concluído: a faixa da semana deixa neutros (livre) os dias antes do início, não "pendente"', () => {
  const s = comecarEm('2026-12-10');
  const faixa = weekStrip({ sched, plan, days: { '2026-12-10': feito }, today: '2026-12-10', firstDay: inicioQueConta(s, '2026-12-10') });
  expect(faixa.map(d => d.status)).toEqual(['livre', 'livre', 'livre', 'feito', 'livre', 'previsto', 'previsto']);
  // Sem firstDay (plano que começou na segunda), a falta da segunda continua "pendente".
  expect(weekStrip({ sched, plan, days: {}, today: '2026-12-10' })[0]?.status).toBe('pendente');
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
