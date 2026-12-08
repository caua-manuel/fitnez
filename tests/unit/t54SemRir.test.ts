import { describe, expect, it } from 'vitest';
import divisoes from '../../src/data/divisoes-padrao.json';
import { TREINO_CORE, rascunhoDaDivisao, type DivisaoJson, type DivisoesJson } from '../../src/domain/divisoes';
import { adicionarTreinoPronto } from '../../src/domain/treinoV2';

// T5.4: exercício sem RIR no JSON de uma divisão que dá RIR por exercício (Pallof press, Prancha) fica marcado semRir e
// não recebe o RIR da semana. As divisões sem RIR em nenhum exercício (Full body, PPL, Tronco/Membros) seguem com o RIR
// da semana, que traz a sequência de segurança dos iniciantes. A tela está em tests/e2e/v2-t5-4.spec.ts.
const dados = divisoes as unknown as DivisoesJson;
const divisao = (id: string) => dados.divisoes.find(d => d.id === id) as DivisaoJson;
const PERFIL = { experience: 'intermediario', duration: 'medio', place: 'academia' } as const;
const itens = (id: string) => rascunhoDaDivisao(divisao(id), PERFIL as never).days.flatMap(d => d.exercises);

describe('T5.4: sem RIR automático nos exercícios sem RIR no JSON', () => {
 it('Upper/Lower + esporte: só o Pallof press fica sem RIR; os outros levam o RIR do JSON', () => {
  const lista = itens('upper-lower-esporte');
  const sem = lista.filter(i => i.semRir);
  expect(sem.map(i => i.name)).toEqual(['Pallof press']);
  expect(sem[0].rir).toBeUndefined();
  expect(lista.filter(i => !i.semRir).every(i => !!i.rir)).toBe(true);
 });
 it('Upper/Lower e Por grupos: Prancha e Pallof press ficam sem RIR', () => {
  expect(itens('upper-lower').filter(i => i.semRir).map(i => i.name)).toEqual(['Prancha', 'Pallof press']);
  expect(itens('por-grupos').filter(i => i.semRir).map(i => i.name)).toEqual(['Prancha']);
 });
 it('Full body, PPL e Tronco/Membros (sem RIR em nenhum exercício) continuam com o RIR da semana', () => {
  for (const id of ['full-body', 'ppl', 'tronco-membros']) expect(itens(id).some(i => i.semRir), id).toBe(false);
 });
 it('o chip Core também não recebe RIR automático', () => {
  const draft = adicionarTreinoPronto({ ...rascunhoDaDivisao(divisao('upper-lower'), PERFIL as never), days: [] }, TREINO_CORE);
  expect(draft.days[0].exercises.every(i => i.semRir)).toBe(true);
 });
});
