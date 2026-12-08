import { describe, expect, it } from 'vitest';
import { datasDoGrafico, faixaDoPeriodo, linhaDosRecordes, linhasDosGrupos, pesoDoPeriodo, pontosDoGrafico, recordesDoPeriodo } from '../../src/domain/evolucaoV2';
import type { RecordeDeCarga } from '../../src/domain/recordesCarga';

const HOJE = '2025-12-18';
const medidas = { '2025-09-01': { p: '72' }, '2025-11-18': { p: '71,2' }, '2025-12-03': { p: '70,6' }, '2025-12-15': { p: '70,1' }, '2025-12-18': { p: '70,0' }, '2025-12-10': { c: '80' } };

describe('Evolução v2: peso do período', () => {
 it('valor atual, variação do período e texto', () => {
  const mes = pesoDoPeriodo(medidas, 'mes', HOJE);
  expect(mes.atual).toBe(70);
  expect(mes.serie.map(p => p.kg)).toEqual([71.2, 70.6, 70.1, 70]);
  expect(mes.texto).toBe('−1,2 kg em 30 dias');
  expect(pesoDoPeriodo(medidas, 'semana', HOJE).texto).toBe('−0,1 kg em 7 dias');
  expect(pesoDoPeriodo(medidas, '3meses', HOJE).serie).toHaveLength(4);
  // Um registro só no período: sem variação, mas o peso atual aparece.
  const um = pesoDoPeriodo({ '2025-12-18': { p: '70' } }, 'mes', HOJE);
  expect([um.atual, um.variacao, um.texto]).toEqual([70, null, null]);
  expect(pesoDoPeriodo({}, 'mes', HOJE).atual).toBeNull();
 });

 it('pontos e datas do gráfico', () => {
  const faixa = faixaDoPeriodo('mes', HOJE);
  expect(faixa).toEqual({ from: '2025-11-18', to: HOJE });
  const pts = pontosDoGrafico(pesoDoPeriodo(medidas, 'mes', HOJE).serie, faixa);
  expect(pts[0]).toEqual({ x: 0, y: 18 });
  expect(pts[pts.length - 1]).toEqual({ x: 326, y: 60 });
  expect(datasDoGrafico(faixa)).toEqual(['18 nov', '3 dez', '18 dez']);
 });
});

describe('Evolução v2: recordes e séries', () => {
 const r = (dia: string, nome: string, kg: number): RecordeDeCarga => ({ exId: nome, nome, dia, kg, reps: 8, ganho: 5 });
 const lista = [r('2025-12-18', 'Leg press', 140), r('2025-12-13', 'Agachamento com barra', 60), r('2025-11-27', 'Puxada frontal', 55), r('2025-08-01', 'Remada', 40)];
 it('recordes por período e a linha do cartão', () => {
  expect(recordesDoPeriodo(lista, 'semana', HOJE).map(x => x.nome)).toEqual(['Leg press']);
  expect(recordesDoPeriodo(lista, 'mes', HOJE)).toHaveLength(2);
  expect(recordesDoPeriodo(lista, '3meses', HOJE)).toHaveLength(3);
  expect(linhaDosRecordes(recordesDoPeriodo(lista, 'mes', HOJE), 'mes')).toBe('2 novos este mês · Leg press 140 kg');
  expect(linhaDosRecordes(recordesDoPeriodo(lista, 'semana', HOJE), 'semana')).toBe('1 novo esta semana · Leg press 140 kg');
  expect(linhaDosRecordes([], 'mes')).toBe('Nenhum novo este mês');
 });

 it('séries por grupo: só grupos com séries, na ordem, com o texto de weeklySets', () => {
  const { linhas, escala } = linhasDosGrupos({ quadriceps: 14, peito: 10, press: 5, core: 3 }, { peito: 10 }, { experiencia: 'intermediario', deload: false });
  expect(linhas.map(l => [l.grupo, l.series, l.status])).toEqual([['peito', 10, 'dentro'], ['press', 5, 'dentro'], ['quadriceps', 14, 'dentro'], ['core', 3, null]]);
  expect(escala).toBe(20);
  // Semana leve: sem rótulo (DELOAD_LINE explica); abaixo da faixa com a semana em andamento também fica sem rótulo.
  expect(linhasDosGrupos({ peito: 2 }, {}, { experiencia: 'intermediario', deload: true }).linhas[0]!.status).toBeNull();
  expect(linhasDosGrupos({ peito: 2 }, {}, { experiencia: 'intermediario', deload: false }).linhas[0]!.status).toBeNull();
  expect(linhasDosGrupos({ peito: 20 }, {}, { experiencia: 'intermediario', deload: false }).linhas[0]!.status).toBe('acima');
 });
});
