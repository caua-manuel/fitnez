import { describe, expect, it } from 'vitest';
import type { StateV3 } from '../../src/application/repository';
import { addDays } from '../../src/domain/calendar';
import { linhasDosGrupos, pesoDoPeriodo } from '../../src/domain/evolucaoV2';
import { linhaDoEstagio, semanasAlcancadas, textoDoProximo } from '../../src/domain/frango';
import { resumoDaSemana, semanaDeAtividades } from '../../src/domain/semanaAtividades';
import { ehDoMes, quando, recordesDeCarga } from '../../src/domain/recordesCarga';
import { weeklySetsByGroup } from '../../src/domain/weeklySets';
import { HOJE_T5, estadoT5 } from '../fixtures/desenho/t5';

// Confere que os dados de teste da T5 dão os números do desenho html/r4 com as regras do app.
describe('dados de teste da T5 (html/r4)', () => {
 const s = estadoT5() as unknown as StateV3;
 const entrada = { days: s.history.days, sched: s.settings.sched, start: s.settings.start, today: HOJE_T5 };
 // 3 semanas pela regra antiga (treinos do plano) e 2 só com treinos livres, que a regra nova conta (issue #33).
 it('Frango focado, 5 semanas alcançadas; 4 de 5 atividades nesta semana', () => {
  const semanas = semanasAlcancadas(entrada).length;
  expect(semanas).toBe(5);
  expect(linhaDoEstagio(semanas)).toBe('Frango focado · 5 semanas alcançadas');
  expect(textoDoProximo(semanas)).toBe('Frango forte em 1 semana');
  expect(resumoDaSemana(semanaDeAtividades(entrada))).toBe('4 de 5');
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
