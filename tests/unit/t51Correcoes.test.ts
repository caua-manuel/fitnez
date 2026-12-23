import { describe, expect, it } from 'vitest';
import type { DietDay, DietOption } from '../../src/domain/diet';
import { CHAVE_DO_DIA, NOMES_DO_DIA, linhaDaRefeicao, nomeDaOpcao, opcoesDoDia } from '../../src/domain/dietaV2';
import { PLAN_DAY_KEY, PLAN_DAY_NAME } from '../../src/domain/mealPlan';
import { TOAST_MS, TOAST_NAV_GRACE_MS, deveSumirAoNavegar, distanciaDoFim } from '../../src/ui/UndoToast';

// T5.1 (revisão do dono na T4 e T5): regras puras das correções a) e b).
const op = (key: string, name: string, kcal: number, p = 20): DietOption => ({ key, name, kcal, p, c: 40, g: 10, items: ['x'] });
const dia = (extra: Partial<DietDay> = {}): DietDay => ({ pick: {}, eaten: {}, skip: {}, water: 0, crea: false, ...extra });

describe('a) opções da refeição para o tipo de dia de hoje', () => {
 // Cardápio do assistente: uma opção por tipo de dia em cada refeição (a causa do "Dia de treino ou dia de descanso").
 const gerado = [{ ...op('t1', 'Dia de treino', 510), items: ['Ovo cozido (1 un = 50 g): 100 g', 'Pão francês (1 un = 50 g): 50 g'] }, op('d1', 'Dia de descanso', 450)];

 it('as chaves e os nomes são os do gerador do cardápio', () => {
  expect(CHAVE_DO_DIA).toEqual(PLAN_DAY_KEY);
  expect(NOMES_DO_DIA).toEqual([PLAN_DAY_NAME.treino, PLAN_DAY_NAME.descanso]);
 });
 it('dia de treino (perna, academia, atividades) mostra só a opção de treino; descanso, só a de descanso', () => {
  for (const t of ['perna', 'academia', 'jiujitsu', 'volei', 'esporte'] as const) expect(opcoesDoDia(gerado, t).map(o => o.key)).toEqual(['t1']);
  expect(opcoesDoDia(gerado, 'descanso').map(o => o.key)).toEqual(['d1']);
 });
 it('opções criadas pela pessoa continuam, depois da opção do dia; cardápio sem tipo de dia fica como está', () => {
  const comCopia = [...gerado, op('B', 'Dia de treino (cópia)', 520)];
  expect(opcoesDoDia(comCopia, 'academia').map(o => o.key)).toEqual(['t1', 'B']);
  const comum = [op('A', 'Iogurte com aveia', 340), op('B', 'Sanduíche', 360)];
  expect(opcoesDoDia(comum, 'descanso')).toEqual(comum);
  // Refeição só com a opção do outro tipo de dia: mostra o que tem (não some).
  expect(opcoesDoDia([op('t1', 'Dia de treino', 300)], 'descanso').map(o => o.key)).toEqual(['t1']);
 });
 it('nome de cada opção: o dela, ou "Opção A/B/C" sem nome ou com o nome do tipo de dia (com mais de uma opção)', () => {
  // T5.2: com mais de uma opção (total 2 ou 3). Com uma opção só, vira o nome do prato (t52Correcoes.test.ts).
  expect(nomeDaOpcao(op('A', 'Iogurte com aveia', 1), 0, 2)).toBe('Iogurte com aveia');
  expect(nomeDaOpcao(op('t1', 'Dia de treino', 1), 0, 2)).toBe('Opção A');
  expect(nomeDaOpcao(op('d1', 'Dia de descanso', 1), 1, 2)).toBe('Opção B');
  expect(nomeDaOpcao(op('C', '  ', 1), 2, 3)).toBe('Opção C');
 });
 it('a linha da Dieta nunca diz "Dia de treino ou dia de descanso"; os números não mudam', () => {
  const l = linhaDaRefeicao(opcoesDoDia(gerado, 'academia'), dia(), 'cafe');
  // T5.2: uma opção só: o nome do prato e sem "1 opção".
  expect(l).toEqual({ titulo: 'Ovo com pão francês', detalhe: 'cerca de 510 kcal', registrada: false, escolhida: null });
  const registrada = linhaDaRefeicao(opcoesDoDia(gerado, 'academia'), dia({ eaten: { cafe: true }, consumed: { cafe: { key: 't1', name: 'Dia de treino', kcal: 510, p: 32, c: 0, g: 0 } } }), 'cafe');
  expect(registrada).toMatchObject({ titulo: 'Ovo com pão francês', detalhe: '510 kcal · 32 g proteína', registrada: true });
  const duas = linhaDaRefeicao(opcoesDoDia([...gerado, op('B', '', 400)], 'descanso'), dia(), 'cafe');
  expect(duas.titulo).toBe('x'); // os dois pratos têm o mesmo nome: aparece uma vez, sem 'Opção A ou opção B'
 });
});

describe('b) avisos (toasts)', () => {
 it('somem sozinhos em 5 s', () => {
  expect(TOAST_MS).toBe(5000);
 });
 it('somem ao trocar de tela, a não ser que a própria ação tenha trocado de tela agora mesmo', () => {
  expect(TOAST_NAV_GRACE_MS).toBeLessThanOrEqual(300); // só o instante da própria troca de tela
  expect(deveSumirAoNavegar(0, 100)).toBe(false);
  expect(deveSumirAoNavegar(0, 500)).toBe(true);
  expect(deveSumirAoNavegar(0, 2000)).toBe(true);
 });
 it('ficam acima do rodapé fixo mais alto da metade de baixo da tela, com 12 px de folga', () => {
  // Barra de abas (topo em 749 numa tela de 844) e rodapé de botões (topo em 740): fica acima dos dois.
  expect(distanciaDoFim([{ top: 749, height: 71 }, { top: 740, height: 104 }], 844)).toBe(116);
  // Elementos na metade de cima ou escondidos não contam; sem rodapé, fica a posição do CSS.
  expect(distanciaDoFim([{ top: 100, height: 60 }, { top: 800, height: 0 }], 844)).toBeNull();
 });
});
