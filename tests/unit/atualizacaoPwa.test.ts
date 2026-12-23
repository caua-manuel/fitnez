import { describe, expect, it } from 'vitest';
import { ehAtualizacao } from '../../src/pwa/atualizacao';

const w = () => ({}) as ServiceWorker;

describe('"Atualização disponível"', () => {
 it('primeira visita: a versão que acabou de ser instalada não é atualização', () => {
  const nova = w();
  expect(ehAtualizacao({ waiting: nova, active: null })).toBe(false);
  // No Safari, a mesma versão pode já estar em uso quando o app confere.
  expect(ehAtualizacao({ waiting: nova, active: nova })).toBe(false);
  expect(ehAtualizacao({ waiting: null, active: nova })).toBe(false);
  expect(ehAtualizacao({ waiting: null, active: null })).toBe(false);
 });
 it('já havia uma versão em uso e outra está esperando: é atualização', () => {
  expect(ehAtualizacao({ waiting: w(), active: w() })).toBe(true);
 });
});
