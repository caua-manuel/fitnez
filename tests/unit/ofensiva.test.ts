import { describe, expect, it } from 'vitest';
import { ofensiva } from '../../src/domain/ofensiva';
import type { DayRecord } from '../../src/application/repository';

// R2 seção 1: nada é guardado; a ofensiva sai do histórico. Semana de 30/11 (segunda) a 06/12/2026 (domingo).
const gym = { k: 'gym', s: 'A' };
const feito: DayRecord = { workout: { sessionId: 'A', status: 'done', startedAt: 1, sets: 1, volume: 1 } } as DayRecord;
const start = '2026-11-30';
const sched = [gym, gym, { k: 'rest' }, gym, { k: 'bjj' }, { k: 'rest' }, { k: 'rest' }];

describe('ofensiva', () => {
 it('semana perfeita: cada dia planejado cumprido soma', () => {
  const r = ofensiva({ start, today: '2026-12-06', sched, days: { '2026-11-30': feito, '2026-12-01': feito, '2026-12-03': feito, '2026-12-04': { acts: { bjj: true } } } });
  expect(r).toEqual({ atual: 4, maior: 4, escudoDisponivel: true, hojeConta: false, semana: ['feito', 'feito', 'livre', 'feito', 'feito', 'livre', 'livre'] });
 });

 it('descanso no meio não conta nem quebra', () => {
  const r = ofensiva({ start, today: '2026-12-03', sched, days: { '2026-11-30': feito, '2026-12-01': feito, '2026-12-03': feito } });
  expect(r).toMatchObject({ atual: 3, hojeConta: true });
  expect(r.semana.slice(0, 4)).toEqual(['feito', 'feito', 'livre', 'feito']);
 });

 it('uma falta gasta o escudo e não quebra; hoje ainda não feito não quebra', () => {
  const r = ofensiva({ start, today: '2026-12-03', sched, days: { '2026-11-30': feito } });
  expect(r).toMatchObject({ atual: 1, maior: 1, escudoDisponivel: false, hojeConta: false });
  expect(r.semana).toEqual(['feito', 'protegido', 'livre', 'hoje', 'planejado', 'livre', 'livre']);
 });

 it('duas faltas na mesma semana quebram a ofensiva', () => {
  const r = ofensiva({ start, today: '2026-12-04', sched, days: { '2026-11-30': feito } });
  expect(r).toMatchObject({ atual: 0, maior: 1 });
  expect(r.semana[1]).toBe('protegido');
  expect(r.semana[3]).toBe('perdido');
 });

 it('treino extra num dia livre conta e soma', () => {
  const r = ofensiva({ start, today: '2026-12-05', sched, days: { '2026-11-30': feito, '2026-12-01': feito, '2026-12-02': feito, '2026-12-03': feito, '2026-12-04': { acts: { bjj: true } }, '2026-12-05': feito } });
  expect(r).toMatchObject({ atual: 6, hojeConta: true });
  expect(r.semana[2]).toBe('feito');
 });

 it('virada de semana renova o escudo', () => {
  const days = { '2026-11-30': feito, '2026-12-03': feito, '2026-12-04': { acts: { bjj: true } } } as Record<string, DayRecord>;
  expect(ofensiva({ start, today: '2026-12-06', sched, days }).escudoDisponivel).toBe(false);
  const r = ofensiva({ start, today: '2026-12-07', sched, days });
  expect(r).toMatchObject({ atual: 3, escudoDisponivel: true });
  expect(r.semana[0]).toBe('hoje');
 });

 it('início do plano no meio da semana: dias antes não quebram; treino concluído antes do início conta (T5.2)', () => {
  const r = ofensiva({ start: '2026-12-03', today: '2026-12-04', sched, days: { '2026-11-30': feito, '2026-12-04': { acts: { bjj: true } } } });
  expect(r).toMatchObject({ atual: 2, maior: 2, hojeConta: true });
  expect(r.semana).toEqual(['feito', 'livre', 'livre', 'protegido', 'feito', 'livre', 'livre']);
  // Sem o treino de antes do início, os dias anteriores seguem ignorados (nem contam, nem quebram).
  const sem = ofensiva({ start: '2026-12-03', today: '2026-12-04', sched, days: { '2026-12-04': { acts: { bjj: true } } } });
  expect(sem).toMatchObject({ atual: 1, maior: 1 });
  expect(sem.semana).toEqual(['livre', 'livre', 'livre', 'protegido', 'feito', 'livre', 'livre']);
 });

 it('atividade fixa feita conta; não marcada é planejada', () => {
  const r = ofensiva({ start, today: '2026-12-04', sched: [{ k: 'bjj' }, { k: 'esporte', label: 'Futebol' }, { k: 'volei' }], days: { '2026-11-30': { acts: { bjj: true } }, '2026-12-01': { acts: { esporte: true } }, '2026-12-02': { acts: { volei: true } } } });
  expect(r).toMatchObject({ atual: 3, maior: 3 });
  expect(r.semana.slice(0, 3)).toEqual(['feito', 'feito', 'feito']);
 });

 it('maior ofensiva lembra o recorde depois de quebrar', () => {
  const r = ofensiva({ start, today: '2026-12-10', sched, days: { '2026-11-30': feito, '2026-12-01': feito } });
  expect(r).toMatchObject({ atual: 0, maior: 2 });
 });

 it('antes do início do plano tudo é livre', () => {
  const r = ofensiva({ start: '2026-12-07', today: '2026-12-03', sched, days: {} });
  expect(r).toEqual({ atual: 0, maior: 0, escudoDisponivel: true, hojeConta: false, semana: Array(7).fill('livre') });
 });
});
