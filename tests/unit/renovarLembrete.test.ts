import { describe, expect, it, vi } from 'vitest';
import { avisosPausados, renovarLembrete, type Marca } from '../../src/pwa/renovarLembrete';

// Issue #31: o servidor apaga inscrições sem atualização há 60 dias, e o app só atualizava ao mudar a configuração.
const push = { code: 'c'.repeat(43), times: { treino: '10:00' } };
function loja(inicial: Marca | null = null) { let v = inicial; return { ler: () => v, gravar: (x: Marca) => { v = x; }, valor: () => v }; }
const data = (n: number) => new Date(Date.UTC(2026, 0, n)).toISOString().slice(0, 10);

describe('renovar a inscrição ao abrir', () => {
 it('60 dias só abrindo o app: renova todo dia, 1 vez por dia', async () => {
  const salvar = vi.fn(async () => undefined), l = loja();
  for (let d = 1; d <= 60; d++) for (let vez = 0; vez < 2; vez++) await renovarLembrete({ push, hoje: data(d), permitido: true, loja: l, salvar });
  expect(salvar).toHaveBeenCalledTimes(60);
  expect(salvar).toHaveBeenLastCalledWith(push.code, push.times, undefined);
 });
 it('sem lembrete ligado, sem código ou sem permissão: nenhuma chamada', async () => {
  const salvar = vi.fn(async () => undefined);
  await renovarLembrete({ push: undefined, hoje: 'd', permitido: true, loja: loja(), salvar });
  await renovarLembrete({ push: { ...push, times: {} }, hoje: 'd', permitido: true, loja: loja(), salvar });
  await renovarLembrete({ push: { times: { dieta: '20:30' } }, hoje: 'd', permitido: true, loja: loja(), salvar });
  await renovarLembrete({ push, hoje: 'd', permitido: false, loja: loja(), salvar });
  expect(salvar).not.toHaveBeenCalled();
 });
 it('sem internet não lança erro e tenta no próximo uso', async () => {
  const l = loja(), salvar = vi.fn(async () => { throw new Error('sem rede'); });
  await expect(renovarLembrete({ push, hoje: 'd', permitido: true, loja: l, salvar })).resolves.toBeUndefined();
  expect(l.valor()).toBeNull();
  const ok = vi.fn(async () => undefined);
  await renovarLembrete({ push, hoje: 'd', permitido: true, loja: l, salvar: ok });
  expect(ok).toHaveBeenCalledTimes(1);
 });
 it('duas chamadas ao mesmo tempo fazem uma só', async () => {
  const salvar = vi.fn(() => new Promise<void>(r => setTimeout(r, 5))), l = loja();
  await Promise.all([renovarLembrete({ push, hoje: 'x', permitido: true, loja: l, salvar }), renovarLembrete({ push, hoje: 'x', permitido: true, loja: l, salvar })]);
  expect(salvar).toHaveBeenCalledTimes(1);
 });
});

// Issue #32
describe('pausa do dia e pausa por ausência', () => {
 it('responder ao dia grava a data uma vez; reabrir o dia tira', async () => {
  const l = loja({ dia: data(1) }), salvar = vi.fn(async () => undefined), base = { push, hoje: data(1), permitido: true, loja: l, salvar };
  await renovarLembrete(base);
  expect(salvar).not.toHaveBeenCalled();
  await renovarLembrete({ ...base, pausa: data(1) }); await renovarLembrete({ ...base, pausa: data(1) });
  expect(salvar.mock.calls).toEqual([[push.code, push.times, data(1)]]);
  await renovarLembrete(base);
  expect(salvar).toHaveBeenLastCalledWith(push.code, push.times, undefined);
 });
 it('uma semana sem abrir: não renova sozinho; espera a resposta', async () => {
  const l = loja({ dia: data(1) }), salvar = vi.fn(async () => undefined);
  expect([avisosPausados(push.times, l.ler(), data(7)), avisosPausados(push.times, l.ler(), data(8)), avisosPausados({}, l.ler(), data(20)), avisosPausados(push.times, null, data(20))]).toEqual([false, true, false, false]);
  await renovarLembrete({ push, hoje: data(8), permitido: true, loja: l, salvar });
  expect(salvar).not.toHaveBeenCalled();
 });
});
