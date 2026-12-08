import { describe, expect, it } from 'vitest';
import { dataDoTopo, emLista, faltamRefeicoes, gruposDoTreino, litros, saudacao } from '../../src/domain/inicioV2';
import type { Plan } from '../../src/application/repository';

describe('Início v2: textos', () => {
 it('data do topo por extenso', () => {
  expect(dataDoTopo('2025-12-04')).toBe('Quinta, 4 de dezembro');
  expect(dataDoTopo('2025-12-06')).toBe('Sábado, 6 de dezembro');
  expect(dataDoTopo('2026-03-01')).toBe('Domingo, 1 de março');
 });

 it('saudação com e sem nome', () => {
  expect(saudacao('Cauã')).toBe('Bora, Cauã');
  expect(saudacao('  ')).toBe('Bora!');
  expect(saudacao(undefined)).toBe('Bora!');
 });

 it('lista em português', () => {
  expect(emLista([])).toBe('');
  expect(emLista(['a'])).toBe('a');
  expect(emLista(['a', 'b'])).toBe('a e b');
  expect(emLista(['a', 'b', 'c'])).toBe('a, b e c');
 });

 it('grupos do treino na ordem, sem repetir', () => {
  const ex = () => ({ n: 'x', s: [3], r: ['8–12'] });
  const plan = { ex: { agach: ex(), leg: ex(), stiff: ex(), mesa: ex(), pant_pe: ex(), supino: ex(), lat_a: ex(), face: ex() }, sess: {
   PA: { name: 'Pernas A', ex: ['agach', 'leg', 'stiff', 'mesa', 'pant_pe'] },
   SA: { name: 'Superior A', ex: ['supino', 'lat_a', 'face'] },
   V: { name: 'Vazio', ex: [] },
  }, order: ['PA', 'SA'] } as unknown as Plan;
  expect(gruposDoTreino(plan, 'PA')).toBe('Quadríceps, posterior e panturrilha');
  expect(gruposDoTreino(plan, 'SA')).toBe('Peito e ombros');
  expect(gruposDoTreino(plan, 'V')).toBe('');
  expect(gruposDoTreino(plan, 'nada')).toBe('');
 });

 it('refeições que faltam', () => {
  expect(faltamRefeicoes(['lanche', 'jantar'])).toBe('Faltam o lanche e o jantar');
  expect(faltamRefeicoes(['jantar'])).toBe('Falta o jantar');
  expect(faltamRefeicoes([])).toBe('Todas as refeições marcadas');
 });

 it('litros com vírgula', () => {
  expect(litros(1.5)).toBe('1,5 L');
  expect(litros(2)).toBe('2 L'); // T5.2: mesmo formato da Dieta (sem ",0")
 });
});
