import { describe, expect, it } from 'vitest';
import { hrefFor, parseRoute } from '../../src/app/router';

describe('rotas por hash', () => {
 it('vazio ou desconhecido cai no início', () => {
  expect(parseRoute('')).toEqual({ tab: 'inicio' });
  expect(parseRoute('#')).toEqual({ tab: 'inicio' });
  expect(parseRoute('#xyz')).toEqual({ tab: 'inicio' });
  expect(parseRoute('#treino/UA/voar')).toEqual({ tab: 'treino', view: 'detalhe', id: 'UA' });
 });
 it('abas simples', () => {
  expect(parseRoute('#dieta')).toEqual({ tab: 'dieta' });
  expect(parseRoute('#evolucao')).toEqual({ tab: 'evolucao' });
  expect(parseRoute('#perfil')).toEqual({ tab: 'perfil' });
 });
 it('treino: lista, detalhe, executar com dia, concluído e editar', () => {
  expect(parseRoute('#treino')).toEqual({ tab: 'treino', view: 'lista' });
  expect(parseRoute('#treino/UA')).toEqual({ tab: 'treino', view: 'detalhe', id: 'UA' });
  expect(parseRoute('#treino/UA/executar?dia=2026-11-17')).toEqual({ tab: 'treino', view: 'executar', id: 'UA', day: '2026-11-17' });
  expect(parseRoute('#treino/UA/concluido?dia=2026-11-17')).toEqual({ tab: 'treino', view: 'concluido', id: 'UA', day: '2026-11-17' });
  expect(parseRoute('#treino/UA/editar')).toEqual({ tab: 'treino', view: 'editar', id: 'UA' });
  expect(parseRoute('#treino/UA/executar?dia=lixo')).toEqual({ tab: 'treino', view: 'executar', id: 'UA' });
 });
 it('treino: novo treino e editor de exercício (\"_\" marca novo)', () => {
  expect(parseRoute('#treino/_/novo')).toEqual({ tab: 'treino', view: 'novo' });
  expect(parseRoute('#treino/_/hoje')).toEqual({ tab: 'treino', view: 'hoje' });
  expect(hrefFor({ tab: 'treino', view: 'hoje' })).toBe('#treino/_/hoje');
  expect(parseRoute('#treino/novo')).toEqual({ tab: 'treino', view: 'detalhe', id: 'novo' });
  expect(parseRoute('#treino/UA/exercicio/supino')).toEqual({ tab: 'treino', view: 'exercicio', id: 'UA', ex: 'supino' });
  expect(parseRoute('#treino/UA/exercicio/_')).toEqual({ tab: 'treino', view: 'exercicio', id: 'UA' });
  expect(parseRoute('#treino/UA/exercicio')).toEqual({ tab: 'treino', view: 'exercicio', id: 'UA' });
  for (const h of ['#treino/_/novo', '#treino/UA/exercicio/supino', '#treino/UA/exercicio/_']) expect(hrefFor(parseRoute(h))).toBe(h);
 });
 it('treino v2: divisões, prévia, criar, montar, biblioteca, semana e revisar', () => {
  expect(parseRoute('#treino/divisoes')).toEqual({ tab: 'treino', view: 'divisoes' });
  expect(parseRoute('#treino/divisoes/ppl')).toEqual({ tab: 'treino', view: 'previa', id: 'ppl' });
  expect(parseRoute('#treino/criar')).toEqual({ tab: 'treino', view: 'criar' });
  expect(parseRoute('#treino/montar/2')).toEqual({ tab: 'treino', view: 'montar', id: '2' });
  expect(parseRoute('#treino/biblioteca/0')).toEqual({ tab: 'treino', view: 'biblioteca', id: '0' });
  expect(parseRoute('#treino/semana')).toEqual({ tab: 'treino', view: 'semana' });
  expect(parseRoute('#treino/revisar')).toEqual({ tab: 'treino', view: 'revisar' });
  expect(parseRoute('#treino/UA/biblioteca')).toEqual({ tab: 'treino', view: 'biblioteca-editar', id: 'UA' });
  expect(parseRoute('#treino/_/biblioteca')).toEqual({ tab: 'treino', view: 'biblioteca-editar' });
  for (const h of ['#treino/divisoes', '#treino/divisoes/ppl', '#treino/criar', '#treino/montar/2', '#treino/biblioteca/0', '#treino/semana', '#treino/revisar', '#treino/UA/biblioteca', '#treino/_/biblioteca']) expect(hrefFor(parseRoute(h))).toBe(h);
 });
 it('treino antigo com id igual a uma rota v2 continua abrindo', () => {
  expect(hrefFor({ tab: 'treino', view: 'detalhe', id: 'semana' })).toBe('#treino/semana/detalhe');
  expect(parseRoute('#treino/semana/detalhe')).toEqual({ tab: 'treino', view: 'detalhe', id: 'semana' });
  expect(parseRoute('#treino/semana/editar')).toEqual({ tab: 'treino', view: 'editar', id: 'semana' });
  expect(parseRoute('#treino/criar/executar?dia=2026-11-17')).toEqual({ tab: 'treino', view: 'executar', id: 'criar', day: '2026-11-17' });
  expect(parseRoute('#treino/UA/detalhe')).toEqual({ tab: 'treino', view: 'detalhe', id: 'UA' });
 });
 it('dieta: refeição, gerenciar e dia', () => {
  expect(parseRoute('#dieta/almoco')).toEqual({ tab: 'dieta', meal: 'almoco' });
  expect(parseRoute('#dieta/almoco/gerenciar')).toEqual({ tab: 'dieta', meal: 'almoco', manage: true });
  expect(parseRoute('#dieta/pos?dia=2026-11-10')).toEqual({ tab: 'dieta', meal: 'pos', day: '2026-11-10' });
  expect(parseRoute('#dieta?dia=2026-11-10')).toEqual({ tab: 'dieta', day: '2026-11-10' });
  expect(parseRoute('#dieta/xyz')).toEqual({ tab: 'dieta' });
  expect(parseRoute('#dieta/almoco?dia=lixo')).toEqual({ tab: 'dieta', meal: 'almoco' });
 });
 it('dieta v2 (T4): Metas, Fim do dia e a opção em edição', () => {
  expect(parseRoute('#dieta/metas')).toEqual({ tab: 'dieta', view: 'metas' });
  expect(parseRoute('#dieta/fim-do-dia')).toEqual({ tab: 'dieta', view: 'fim-do-dia' });
  expect(parseRoute('#dieta/lanche/gerenciar?opcao=B')).toEqual({ tab: 'dieta', meal: 'lanche', manage: true, option: 'B' });
  expect(parseRoute('#dieta/lanche?opcao=B')).toEqual({ tab: 'dieta', meal: 'lanche' });
  for (const h of ['#dieta/metas', '#dieta/fim-do-dia', '#dieta/lanche/gerenciar?opcao=B', '#dieta/lanche/gerenciar?dia=2026-11-10&opcao=B']) expect(hrefFor(parseRoute(h))).toBe(h);
 });
 it('hrefFor(parseRoute(h)) === h para rotas válidas', () => {
  for (const h of ['#dieta/cafe', '#dieta/jantar/gerenciar', '#dieta/almoco?dia=2026-11-10', '#dieta/almoco/gerenciar?dia=2026-11-10', '#dieta?dia=2026-11-10', '#inicio', '#dieta', '#evolucao', '#evolucao/frango', '#evolucao/recordes', '#evolucao/mais', '#perfil', '#treino', '#treino/UA', '#treino/UA/executar?dia=2026-11-17', '#treino/UA/concluido?dia=2026-11-17', '#treino/UA/editar', '#treino/novo/editar']) expect(hrefFor(parseRoute(h))).toBe(h);
 });
});
