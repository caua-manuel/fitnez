import { describe, expect, it } from 'vitest';
import type { DietDay, DietOption } from '../../src/domain/diet';
import { defaultDietTargets, LIMITS } from '../../src/domain/dietTargets';
import {
 HORARIO, comiOutraCoisa, linhaDaRefeicao, metaDoGrupo, mudarNoGrupo, mudarProteina, mudarGordura, mudarAgua, outrosTiposDoGrupo, PASSO, resumoDasOpcoes, tipoDoDiaTexto,
} from '../../src/domain/dietaV2';

// T4 (redesenho v2, html/r3): regras das telas novas da Dieta. Números e metas não mudam: só a forma de mostrar e de ajustar.
const op = (key: string, name: string, kcal: number, p = 20): DietOption => ({ key, name, kcal, p, c: 40, g: 10, items: ['x'] });
const dia = (extra: Partial<DietDay> = {}): DietDay => ({ pick: {}, eaten: {}, skip: {}, water: 0, crea: false, ...extra });

describe('linha de cada refeição (html/r3/01)', () => {
 it('horários de referência', () => {
  expect(HORARIO).toEqual({ cafe: '7h', almoco: '12h', lanche: '16h', pos: 'logo depois do treino', jantar: '20h' });
 });
 it('"N opções · cerca de N kcal" pela média das opções', () => {
  expect(resumoDasOpcoes([op('A', 'Iogurte com aveia', 340), op('B', 'Sanduíche', 360)])).toBe('2 opções · cerca de 350 kcal');
  expect(resumoDasOpcoes([op('A', 'a', 600), op('B', 'b', 650), op('C', 'c', 700)])).toBe('3 opções · cerca de 650 kcal');
  expect(resumoDasOpcoes([op('A', 'a', 333)])).toBe('cerca de 330 kcal'); // T5.2: sem "1 opção"
  expect(resumoDasOpcoes([])).toBe('Sem opções');
 });
 it('registrada: a opção comida com kcal e proteína; escolhida sem registro: a opção; sem escolha: os nomes das opções', () => {
  const ops = [op('A', 'Iogurte com aveia', 340, 22), op('B', 'Sanduíche', 360, 26)];
  const comido = linhaDaRefeicao(ops, dia({ eaten: { lanche: true }, consumed: { lanche: { key: 'A', name: 'Iogurte com aveia', kcal: 340, p: 22, c: 0, g: 0 } } }), 'lanche');
  expect(comido).toEqual({ titulo: 'Iogurte com aveia', detalhe: '340 kcal · 22 g proteína', registrada: true, escolhida: ops[0] });
  expect(linhaDaRefeicao(ops, dia({ pick: { lanche: 'B' } }), 'lanche')).toEqual({ titulo: 'Sanduíche', detalhe: '360 kcal · 26 g proteína', registrada: false, escolhida: ops[1] });
  expect(linhaDaRefeicao(ops, dia(), 'lanche')).toEqual({ titulo: 'Iogurte com aveia ou sanduíche', detalhe: '2 opções · cerca de 350 kcal', registrada: false, escolhida: null });
  const tres = [...ops, op('C', 'Sopa', 300)];
  expect(linhaDaRefeicao(tres, dia(), 'jantar').titulo).toBe('Iogurte com aveia, sanduíche ou sopa');
  expect(linhaDaRefeicao([...tres, op('D', 'Omelete', 300)], dia(), 'jantar').titulo).toBe('Iogurte com aveia, sanduíche e mais 2');
  // Prato com vírgula ou "ou" no nome: separa por ponto, para não misturar os pratos.
  expect(linhaDaRefeicao([op('A', 'Arroz, feijão e frango', 700), op('B', 'Macarrão com carne', 700)], dia(), 'almoco').titulo).toBe('Arroz, feijão e frango · Macarrão com carne');
  // Nomes repetidos aparecem uma vez; sem opções, diz isso.
  expect(linhaDaRefeicao([op('A', 'Sopa', 300), op('B', 'Sopa', 310)], dia(), 'jantar').titulo).toBe('Sopa');
  expect(linhaDaRefeicao([], dia(), 'jantar').titulo).toBe('Sem opções no cardápio');
 });
 it('"Comi fora": registro com nome e kcal opcional, no mesmo formato da dieta', () => {
  const d = comiOutraCoisa(dia({ pick: { jantar: 'A' } }), 'jantar', '  Pizza ', 800);
  expect(d.eaten.jantar).toBe(true);
  expect(d.consumed?.jantar).toEqual({ key: 'outra', name: 'Pizza', kcal: 800, p: 0, c: 0, g: 0 });
  expect(comiOutraCoisa(dia(), 'jantar', '', null).consumed?.jantar).toEqual({ key: 'outra', name: 'Comi fora', kcal: 0, p: 0, c: 0, g: 0 });
  expect(linhaDaRefeicao([op('A', 'Arroz', 600)], d, 'jantar')).toMatchObject({ titulo: 'Pizza', registrada: true });
 });
 it('tipo de dia na linha "Hoje · dia de treino"', () => {
  expect(tipoDoDiaTexto('academia')).toBe('dia de treino');
  expect(tipoDoDiaTexto('perna')).toBe('dia de treino');
  expect(tipoDoDiaTexto('descanso')).toBe('dia de descanso');
  expect(tipoDoDiaTexto('jiujitsu')).toBe('dia de jiu-jitsu');
  expect(tipoDoDiaTexto('volei')).toBe('dia de vôlei');
  expect(tipoDoDiaTexto('esporte')).toBe('dia de esporte');
 });
});

describe('metas por "Dia de treino | Dia de descanso" (html/r3/04)', () => {
 const t = defaultDietTargets();
 it('o dia de treino mostra o tipo de hoje (se for treino) ou academia; o descanso, o descanso', () => {
  expect(metaDoGrupo(t.days, 'treino', 'perna')).toEqual(t.days.perna);
  expect(metaDoGrupo(t.days, 'treino', 'descanso')).toEqual(t.days.academia);
  expect(metaDoGrupo(t.days, 'descanso', 'perna')).toEqual(t.days.descanso);
 });
 it('+ e − mudam todos os tipos de treino pelo mesmo passo: as diferenças entre eles ficam', () => {
  const d = mudarNoGrupo(t.days, 'treino', 'kcal', +1);
  for (const k of ['perna', 'academia', 'jiujitsu', 'volei'] as const) expect(d[k].kcal).toBe(t.days[k].kcal + PASSO.kcal);
  expect(d.descanso).toEqual(t.days.descanso);
  expect(d.perna.kcal - d.academia.kcal).toBe(t.days.perna.kcal - t.days.academia.kcal);
  const c = mudarNoGrupo(t.days, 'descanso', 'carbs', -1);
  expect(c.descanso.carbs).toBe(t.days.descanso.carbs - PASSO.carbs);
  expect(c.perna).toEqual(t.days.perna);
 });
 it('esporte com meta própria acompanha o treino; sem meta própria, segue o vôlei', () => {
  const comEsporte = { ...t.days, esporte: { kcal: 2500, carbs: 300 } };
  expect(mudarNoGrupo(comEsporte, 'treino', 'kcal', -1).esporte).toEqual({ kcal: 2500 - PASSO.kcal, carbs: 300 });
  expect(mudarNoGrupo(t.days, 'treino', 'kcal', -1).esporte).toBeUndefined();
 });
 it('os limites de hoje valem: nenhum tipo passa do mínimo ou do máximo', () => {
  const baixo = { ...t.days, academia: { kcal: LIMITS.kcal.min, carbs: LIMITS.carbs.min } };
  const d = mudarNoGrupo(baixo, 'treino', 'kcal', -1);
  expect(d.academia.kcal).toBe(LIMITS.kcal.min);
  expect(mudarNoGrupo(baixo, 'treino', 'carbs', -1).academia.carbs).toBe(LIMITS.carbs.min);
  expect(mudarProteina(LIMITS.protein.max, +1)).toBe(LIMITS.protein.max);
  expect(mudarProteina(150, -1)).toBe(150 - PASSO.protein);
  expect(mudarGordura(LIMITS.fat.min, -1)).toBe(LIMITS.fat.min);
  expect(mudarAgua(2.5, +1)).toBe(3);
  expect(mudarAgua(LIMITS.water.min, -1)).toBe(LIMITS.water.min);
  expect(mudarAgua(LIMITS.water.max, +1)).toBe(LIMITS.water.max);
 });
 it('os outros tipos de treino com valor diferente aparecem para não ficarem escondidos', () => {
  expect(outrosTiposDoGrupo(t.days, 'treino', 'academia', ['perna', 'academia', 'jiujitsu'])).toEqual(
   [{ tipo: 'perna', kcal: t.days.perna.kcal }, { tipo: 'jiujitsu', kcal: t.days.jiujitsu.kcal }].filter(x => x.kcal !== t.days.academia.kcal));
  expect(outrosTiposDoGrupo(t.days, 'descanso', 'descanso', ['descanso'])).toEqual([]);
 });
});
