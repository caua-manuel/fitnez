import { describe, expect, it, vi } from 'vitest';
import { renovarLembrete } from '../../src/pwa/renovarLembrete';

// Issue #31: o servidor apaga inscrições sem atualização há 60 dias, e o app só atualizava ao mudar a configuração.
const push = { code: 'c'.repeat(43), times: { treino: '10:00' } };
function loja(inicial: string | null = null) { let v = inicial; return { ler: () => v, gravar: (x: string) => { v = x; }, valor: () => v }; }

describe('renovar a inscrição ao abrir', () => {
 it('60 dias só abrindo o app: renova todo dia, 1 vez por dia', async () => {
  const salvar = vi.fn(async () => undefined), l = loja();
  for (let d = 1; d <= 60; d++) for (let vez = 0; vez < 2; vez++) await renovarLembrete({ push, hoje: `dia-${d}`, permitido: true, loja: l, salvar });
  expect(salvar).toHaveBeenCalledTimes(60);
  expect(salvar).toHaveBeenLastCalledWith(push.code, push.times);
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
