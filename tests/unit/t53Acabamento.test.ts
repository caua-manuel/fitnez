import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Payload, StateV3 } from '../../src/application/repository';
import divisoes from '../../src/data/divisoes-padrao.json';
import { semanaDentroDasRegras, tipoDoTreino, treinoDaRotina, type DivisaoJson, type DivisoesJson } from '../../src/domain/divisoes';
import { FOTOS_DE_PRATO, fotoDoPrato } from '../../src/domain/dietaV2';
import { defaultOnboardingStart } from '../../src/domain/onboarding';
import { semanaComAtividades } from '../../src/domain/primeiroAcesso';
import { MENU_NOTE, metaAjustada } from '../../src/features/dieta/dietData';

// T5.3 (acabamento): respostas do dono às 4 perguntas do RELATORIO-T5.2 e os 3 acabamentos. Regras puras de cada item;
// as telas estão em tests/e2e/v2-t5-3.spec.ts.
const dados = divisoes as unknown as DivisoesJson;
const divisao = (id: string) => dados.divisoes.find(d => d.id === id) as DivisaoJson;
const JIU_E_VOLEI = [{ kind: 'luta' as const, days: [2] }, { kind: 'esporte' as const, days: [5], label: 'Vôlei' }];

describe('1) semana sem treino no domingo: dias livres primeiro, ordem A/B ajustada', () => {
 it('4 dias, jiu-jitsu na quarta e vôlei no sábado: seg Lower A, ter Upper A, qui Lower B, sex Upper B', () => {
  const div = divisao('upper-lower-esporte');
  const { week, sched } = semanaComAtividades(div, { daysPerWeek: 4, activities: JIU_E_VOLEI });
  expect(week.map(i => (i === null ? null : div.treinos[i].nome))).toEqual(['Lower A', 'Upper A', null, 'Lower B', 'Upper B', null, null]);
  // A rotina gravada (fonte única, divisoes.ts) diz o mesmo: o Plano pronto e as telas leem dela.
  week.forEach((i, d) => expect(treinoDaRotina(sched, d)).toBe(i === null ? null : String(i)));
  expect(sched[6]).toEqual({ k: 'rest' });
 });

 it('Full body com 3 dias e jiu-jitsu na quarta: nunca dois Full body seguidos (o distribuidor punha seg e ter)', () => {
  const div = divisao('full-body');
  const { week } = semanaComAtividades(div, { daysPerWeek: 3, activities: [{ kind: 'luta', days: [2] }] });
  const dias = week.map((t, d) => (t === null ? -1 : d)).filter(d => d >= 0);
  expect(dias).toHaveLength(3);
  expect(dias.every(d => week[(d + 1) % 7] === null)).toBe(true);
  expect(week[2]).toBeNull();
  expect(week[6]).toBeNull();
 });

 it('semanaDentroDasRegras: semana já dentro das regras fica igual; fora delas, prefere sem domingo', () => {
  const perna = (t: number) => t === 1;
  const ok = [0, 1, null, 0, 1, null, null];
  expect(semanaDentroDasRegras(ok, Array(7).fill(false), perna, perna)).toEqual(ok);
  // Pernas na terça, véspera da atividade de quarta: muda para um dia que não é véspera, sem usar o domingo.
  const ocupado = [false, false, true, false, false, false, false];
  const nova = semanaDentroDasRegras([0, 1, null, null, null, null, null], ocupado, perna, perna);
  expect(nova[1]).not.toBe(1);
  expect(nova[6]).toBeNull();
  expect(nova.filter(t => t !== null).sort()).toEqual([0, 1]);
 });

 it('nas divisões recomendadas, com jiu-jitsu e vôlei, a ordem A/B de cada tipo segue o JSON', () => {
  const ehPerna = (div: DivisaoJson, i: number) => tipoDoTreino(div.treinos[i].nome) === 'pernas';
  for (const [id, n] of [['upper-lower', 4], ['upper-lower-esporte', 4], ['full-body', 3]] as const) {
   const div = divisao(id);
   const { week } = semanaComAtividades(div, { daysPerWeek: n, activities: JIU_E_VOLEI });
   for (const pernas of [true, false]) {
    const ids = week.filter((t): t is number => t !== null && ehPerna(div, t) === pernas).map(t => div.treinos[t].id);
    // A ordem da semana do JSON (de segunda a domingo), só os treinos deste tipo, até a quantidade da semana montada.
    const json = (['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'] as const).map(d => div.semana[d]).filter((x): x is string => !!x)
     .filter(x => ehPerna(div, div.treinos.findIndex(t => t.id === x)) === pernas).slice(0, ids.length);
    expect(ids, `${id} ${n}`).toEqual(json);
   }
  }
 });
});

describe('2) a meta muda conforme o treino feito e a Dieta diz isso', () => {
 const sched: Payload[] = [{ k: 'gym', s: 'UA' }, { k: 'gym', s: 'LA' }, { k: 'bjj' }, { k: 'gym', s: 'UB' }, { k: 'gym', s: 'LB' }, { k: 'rest' }, { k: 'rest' }];
 const estado = (dias: Record<string, unknown>) => ({
  settings: { sched, start: '2026-12-07' },
  history: { days: dias },
  catalog: { plan: { sess: { UA: { name: 'Upper A', ex: [] }, LA: { name: 'Lower A', ex: [] }, UB: { name: 'Upper B', ex: [] }, LB: { name: 'Lower B', ex: [] } } } },
 }) as unknown as StateV3;
 const fez = (id: string) => ({ workout: { sessionId: id, startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 0 } });
 const SEG = '2026-12-07', TER = '2026-12-08';

 it('segunda é dia de Upper A; fez Lower A: "Meta ajustada: você fez Lower hoje"', () => {
  expect(metaAjustada(estado({ [SEG]: fez('LA') }), SEG, SEG)).toBe('Meta ajustada: você fez Lower hoje');
 });
 it('terça é dia de Lower A; fez Upper B: "Meta ajustada: você fez Upper hoje"', () => {
  expect(metaAjustada(estado({ [TER]: fez('UB') }), TER, TER)).toBe('Meta ajustada: você fez Upper hoje');
 });
 it('outro dia: "neste dia" em vez de "hoje"', () => {
  expect(metaAjustada(estado({ [SEG]: fez('LA') }), SEG, TER)).toBe('Meta ajustada: você fez Lower neste dia');
 });
 it('sem linha: sem treino, com o treino do dia, ou com outro treino do mesmo tipo (a meta não muda)', () => {
  expect(metaAjustada(estado({}), SEG, SEG)).toBeNull();
  expect(metaAjustada(estado({ [SEG]: fez('UA') }), SEG, SEG)).toBeNull();
  expect(metaAjustada(estado({ [SEG]: fez('UB') }), SEG, SEG)).toBeNull();
 });
});

describe('4) o plano começa hoje por padrão, em qualquer dia da semana', () => {
 it('quarta 09/12/2026: a data gravada é a segunda desta semana (07/12), não a próxima', () => {
  expect(defaultOnboardingStart('2026-12-09')).toBe('2026-12-07');
  expect(defaultOnboardingStart('2026-12-07')).toBe('2026-12-07');
  expect(defaultOnboardingStart('2026-12-13')).toBe('2026-12-07');
 });
});

describe('acabamentos', () => {
 it('foto do prato: só a que combina; sem foto que combine, nenhuma (a tela mostra o Frango)', () => {
  // O caso do dono: lanche de sardinha não mostra granola com morango.
  expect(fotoDoPrato(['Sardinha em lata drenada (1 lata = 85 g): 85 g', 'Aveia em flocos (30 g = 3 col. sopa): 20 g'])).toBeNull();
  expect(fotoDoPrato(['Iogurte natural: 170 g', 'Granola: 30 g', 'Morango: 100 g'])).toBe('lanche');
  expect(fotoDoPrato(['Peito de frango grelhado: 150 g', 'Salada de folhas: 100 g', 'Azeite: 5 ml'])).toBe('almoco');
  expect(fotoDoPrato(['Arroz branco · 150 g', 'Feijão carioca · 1 concha', 'Peito de frango · 150 g', 'Salada de folhas com tomate'])).toBe('almoco-A');
  expect(fotoDoPrato(['Ovo cozido · 2 unidades', 'Pão de forma integral · 2 fatias', 'Banana · 1 média'])).toBe('cafe-A');
  expect(fotoDoPrato(['Aveia em flocos: 40 g', 'Banana prata: 1 un'])).toBe('cafe');
  expect(fotoDoPrato(['Salmão grelhado: 150 g', 'Batata-doce cozida: 150 g', 'Brócolis: 80 g'])).toBe('jantar');
  // Iogurte com aveia: a foto do lanche tem granola, não aveia; a do café tem aveia, não iogurte. Nenhuma.
  expect(fotoDoPrato(['Iogurte natural: 170 g', 'Aveia em flocos: 20 g'])).toBeNull();
  expect(fotoDoPrato([])).toBeNull();
 });
 it('cada foto da lista existe em public/img/meal', () => {
  for (const f of FOTOS_DE_PRATO) expect(existsSync(`public/img/meal/${f.arquivo}.jpg`), f.arquivo).toBe(true);
 });
 it('"Os valores estão a verificar" vira "Os valores ainda estão em revisão"', () => {
  expect(MENU_NOTE).toContain('Os valores ainda estão em revisão.');
  expect(MENU_NOTE).not.toContain('a verificar');
 });
});
