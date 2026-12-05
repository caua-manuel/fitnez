import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import dados from '../../src/data/divisoes-padrao.json';
import original from '../../docs/redesenho/assets/divisoes-padrao.json';
import {
 CHIPS_CRIAR, ILUSTRADOS, NOTA_UMA_OU_DUAS, catalogoDivisoes, exercicioDoCatalogo, idDoNome, rascunhoDaDivisao, recomendarDivisao, semanaDaDivisao,
 temIlustracao, totalExercicios, treinoDoChip, type DivisoesJson,
} from '../../src/domain/divisoes';
import { manualPlanForMerge, manualPrescription } from '../../src/domain/manualPlan';
import { seriesPorSemana } from '../../src/domain/treinoV2';

const json = dados as DivisoesJson;
const perfil = { experience: 'intermediario', duration: 'medio', place: 'academia' } as const;
const catalogo = catalogoDivisoes();
const div = (id: string) => json.divisoes.find(d => d.id === id)!;

describe('divisões do dono (JSON)', () => {
 it('a cópia em src/data é igual ao arquivo enviado pelo dono', () => {
  expect(dados).toEqual(original);
  expect(json.divisoes.map(d => d.id)).toEqual(['upper-lower-esporte', 'upper-lower', 'full-body', 'ppl', 'tronco-membros', 'por-grupos']);
 });

 it('todos os nomes (exercícios e alternativas) resolvem para um exercício do catálogo, com ilustração ou inicial', () => {
  const nomes = new Set(json.divisoes.flatMap(d => d.treinos.flatMap(t => t.ex.flatMap(e => [e.nome, ...e.alternativas]))));
  for (const nome of nomes) {
   const id = idDoNome(nome);
   expect(id, nome).toBeTruthy();
   const ex = exercicioDoCatalogo(id!);
   expect(ex, nome).toBeTruthy();
   expect(ex!.g, nome).toBeTruthy();
   // Sem ilustração parecida a interface mostra a inicial: o nome precisa ter uma letra.
   expect(temIlustracao(id!) || /^[A-Za-zÀ-ú]/.test(ex!.n), nome).toBe(true);
  }
 });

 it('Upper / Lower + esporte: 31 exercícios, Upper A com 16 séries e Peito com 6 séries no mínimo', () => {
  const d = div('upper-lower-esporte');
  expect(totalExercicios(d)).toBe(31);
  const rascunho = rascunhoDaDivisao(d, perfil);
  const upperA = rascunho.days[0].exercises.map(i => manualPrescription(rascunho, i, catalogo));
  expect(upperA.reduce((n, e) => n + e.s[0], 0)).toBe(16);
  const series = Object.fromEntries(seriesPorSemana(rascunho, catalogo).map(g => [g.grupo, g.series]));
  expect(series).toEqual({ Peito: 6, Costas: 8, Ombros: 8, Braços: 12, Pernas: 15, Panturrilha: 4, Core: 2 });
 });

 it('Full body B tem 10 exercícios e a semana sugerida vem do JSON', () => {
  expect(div('full-body').treinos[1].ex).toHaveLength(10);
  expect(semanaDaDivisao(div('upper-lower-esporte'))).toEqual([0, 1, null, 2, null, 3, null]);
  expect(semanaDaDivisao(div('ppl'))).toEqual([0, 1, null, 2, 0, 1, null]);
 });

 it('todo número de séries, repetições e RIR do JSON aparece igual no plano gerado', () => {
  for (const d of json.divisoes) {
   const rascunho = rascunhoDaDivisao(d, perfil);
   const plano = manualPlanForMerge(rascunho, catalogo);
   d.treinos.forEach((t, ti) => {
    const sess = plano.sess[plano.order[ti]];
    expect(sess.name).toBe(t.nome);
    expect(sess.ex).toHaveLength(t.ex.length);
    t.ex.forEach((e, i) => {
     const ex = plano.ex[sess.ex[i]];
     const [min, max] = e.series.split('–').map(Number);
     expect(ex.n, `${d.id}/${t.nome}/${e.nome}`).toBe(e.nome);
     expect(ex.s).toEqual([max ?? min, max ?? min, max ?? min]);
     if (max) { expect(ex.smin).toBe(min); expect(ex.t).toContain(NOTA_UMA_OU_DUAS); } else expect(ex.smin).toBeUndefined();
     expect(ex.r).toEqual([e.reps ?? '', e.reps ?? '', e.reps ?? '']);
     expect(ex.rir).toBe(e.rir ?? undefined);
     expect(ex.nota).toBe(e.nota ?? undefined);
     const alts = e.alternativas.map(idDoNome).filter(a => a && a !== idDoNome(e.nome));
     expect(ex.alt?.length ?? 0, `${e.nome}: alternativas`).toBe(alts.length);
     for (const altId of ex.alt ?? []) expect(plano.ex[altId].s).toEqual(ex.s);
    });
   });
  }
 });

 it('a primeira alternativa aparece no Montar ("ou supino máquina")', () => {
  const rascunho = rascunhoDaDivisao(div('upper-lower-esporte'), perfil);
  expect(rascunho.days[0].exercises[0]).toMatchObject({ name: 'Supino reto', alt: ['supino_maquina'], altNames: ['Supino máquina'], rir: '2' });
 });

 it('recomenda a divisão pelas respostas guardadas; sem respostas, nenhuma', () => {
  const base = { activities: [], pains: [] as never[] };
  expect(recomendarDivisao(null)).toBeNull();
  expect(recomendarDivisao({ ...base, daysPerWeek: 2 })).toBe('full-body');
  expect(recomendarDivisao({ ...base, daysPerWeek: 3 })).toBe('full-body');
  expect(recomendarDivisao({ ...base, daysPerWeek: 4 })).toBe('upper-lower');
  expect(recomendarDivisao({ ...base, daysPerWeek: 4, activities: [{ kind: 'luta', days: [0, 2] }] })).toBe('upper-lower-esporte');
  expect(recomendarDivisao({ ...base, daysPerWeek: 4, pains: ['joelho'] })).toBe('upper-lower-esporte');
  expect(recomendarDivisao({ ...base, daysPerWeek: 5 })).toBe('ppl');
  expect(recomendarDivisao({ ...base, daysPerWeek: 6 })).toBe('ppl');
 });

 it('os chips de Criar trazem os treinos certos e o Core da R5', () => {
  expect(CHIPS_CRIAR.map(c => treinoDoChip(c, json).nome)).toEqual(['Upper A', 'Lower A', 'Full body A', 'Push', 'Pull', 'Legs', 'Braços e ombros', 'Core']);
  const core = treinoDoChip('Core', json).ex;
  expect(core.map(e => [e.nome, e.series, e.reps])).toEqual([['Prancha', '2', null], ['Pallof press', '2', '10–15'], ['Abdominal na polia', '2', '10–15'], ['Dead bug', '2', null]]);
 });
});

it('a lista de ilustrações é a da pasta public/img/exercise (sem ilustração esquecida nem inventada)', () => {
 const pasta = readdirSync(new URL('../../public/img/exercise/', import.meta.url)).filter(f => f.endsWith('-1.webp')).map(f => f.replace(/-1.webp$/, ''));
 expect([...ILUSTRADOS].sort()).toEqual(pasta.sort());
});
