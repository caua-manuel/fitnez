import { describe, expect, it } from 'vitest';
import { ABERTURAS_MAX, diaRespondido, registrarAbertura, resumoAberturas } from '../../src/domain/aberturas';
import { addDays } from '../../src/domain/calendar';

// Issue #26: "abri sem lembrar?".
describe('registrar', () => {
 it('um por dia; a primeira abertura do dia vale', () => {
  const a = registrarAbertura(undefined, '2026-12-22', 'icone');
  expect(a).toEqual({ '2026-12-22': 'icone' });
  expect(registrarAbertura(a, '2026-12-22', 'aviso')).toBe(a);
  expect(registrarAbertura(a, '2026-12-23', 'aviso')).toEqual({ '2026-12-22': 'icone', '2026-12-23': 'aviso' });
 });
 it('guarda no máximo 400 dias, os mais recentes', () => {
  let a = {}; for (let i = 0; i < ABERTURAS_MAX + 5; i++) a = registrarAbertura(a, addDays('2025-01-01', i), 'icone');
  expect(Object.keys(a)).toHaveLength(ABERTURAS_MAX);
  expect(a).not.toHaveProperty('2025-01-01');
 });
});
describe('resposta e resumo', () => {
 it('"hoje não" responde; dia só com refeição ou escolha de amanhã, não', () => {
  expect(diaRespondido({ resp: 'nao' })).toBe(true);
  expect(diaRespondido({ acts: { bjj: true } })).toBe(true);
  expect(diaRespondido({ amanha: 'bjj', diet: { water: 1 } })).toBe(false);
  expect(diaRespondido(undefined)).toBe(false);
 });
 it('conta só o que abriu por conta própria e respondeu', () => {
  const r = resumoAberturas({ today: '2026-12-22', janela: 7, aberturas: { '2026-12-22': 'icone', '2026-12-21': 'aviso', '2026-12-20': 'icone', '2026-12-10': 'icone' },
   days: { '2026-12-22': { resp: 'nao' }, '2026-12-21': { acts: { volei: true } }, '2026-12-19': { acts: { bjj: true } } } });
  expect(r).toEqual({ abertos: 3, porAviso: 1, sozinho: 1 });
 });
});
