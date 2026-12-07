import { describe, expect, it } from 'vitest';
import type { StateV3 } from '../../src/application/repository';
import { addDays } from '../../src/domain/calendar';
import { linhasDosGrupos, pesoDoPeriodo } from '../../src/domain/evolucaoV2';
import { linhaDoEstagio, semanasCumpridas, textoDoProximo } from '../../src/domain/frango';
import { ofensiva } from '../../src/domain/ofensiva';
import { ehDoMes, quando, recordesDeCarga } from '../../src/domain/recordesCarga';
import { weeklySetsByGroup } from '../../src/domain/weeklySets';
import { HOJE_T5, estadoT5 } from '../fixtures/desenho/t5';

// Confere que os dados de teste da T5 dão os números do desenho html/r4 com as regras do app.
describe('dados de teste da T5 (html/r4)', () => {
 const s = estadoT5() as unknown as StateV3;
 const entrada = { days: s.history.days, sched: s.settings.sched, start: s.settings.start, today: HOJE_T5 };
 // O desenho diz "semana 3 de 12" com 3 semanas cumpridas; desde a T5.1 (d) a contagem mostrada começa em 1: semana 4.
 it('Frango focado, 3 semanas cumpridas (semana 4 de 12); ofensiva 12, maior 21, 1 escudo', () => {
  const semanas = semanasCumpridas(entrada);
  expect(semanas).toBe(3);
  expect(linhaDoEstagio(semanas)).toBe('Frango focado · semana 4 de 12');
  expect(textoDoProximo(semanas)).toBe('Frango forte em 3 semanas');
  const o = ofensiva(entrada);
  expect([o.atual, o.maior, o.escudoDisponivel]).toEqual([12, 21, true]);
 });
 it('peso 70,0 kg, −1,2 kg em 30 dias', () => {
  expect(pesoDoPeriodo(s.history.measurements, 'mes', HOJE_T5).texto).toBe('−1,2 kg em 30 dias');
 });
 it('os 5 recordes do desenho, 3 deste mês', () => {
  const r = recordesDeCarga(s.history.days, s.catalog.plan, HOJE_T5);
  expect(r.map(x => [x.nome, quando(x.dia, HOJE_T5), x.reps, x.kg, x.ganho, ehDoMes(x, HOJE_T5)])).toEqual([
   ['Leg press', 'hoje', 10, 140, 10, true],
   ['Agachamento com barra', 'há 5 dias', 8, 60, 5, true],
   ['Supino reto', 'há 9 dias', 8, 50, 2.5, true],
   ['Puxada frontal', 'há 3 semanas', 10, 55, 5, false],
   ['Stiff com barra', 'há 1 mês', 8, 50, 10, false],
  ]);
 });
 it('séries da semana: peito 10, costas 12, ombros 5, bíceps 8, quadríceps 14', () => {
  const feitas = weeklySetsByGroup(s.history.days, s.catalog.plan, addDays(HOJE_T5, -3));
  expect(linhasDosGrupos(feitas, {}, { experiencia: null, deload: false }).linhas.map(l => [l.grupo, l.series])).toEqual([['peito', 10], ['costas', 12], ['press', 5], ['biceps', 8], ['quadriceps', 14]]);
 });
});
