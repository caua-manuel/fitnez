import { describe, expect, it } from 'vitest';
import { restoredState, transferableText } from '../../src/data/capacity';
import { foundation } from '../../src/data/migration';
import { validateState } from '../../src/data/validation';
import { exportDietCsv, exportLoadsCsv, exportMeasuresCsv } from '../../src/domain/csv';
import { buildPlanShare } from '../../src/domain/planShare';

const time = Date.parse('2026-11-25T13:00:00Z');
const code = 'A'.repeat(43);
function stateWithPush() {
 const state = foundation(time);
 state.settings.notifications = { enabled: true, restEnd: true, push: { code, times: { treino: '10:00' } } };
 return state;
}

describe('privacidade dos lembretes', () => {
 it('exclui código e horários ativos do JSON, mesmo nas cópias de recuperação, do CSV e do plano', () => {
  const state = stateWithPush();
  state.recovery.previous = { state: stateWithPush() };
  const backup = transferableText(state, foundation(time), time);
  expect(backup).not.toContain(code);
  expect(JSON.parse(backup).state.settings.notifications).toEqual({ enabled: true, restEnd: true });
  const { history, catalog } = state;
  expect(exportLoadsCsv(history.days, catalog.plan)).not.toContain(code);
  expect(exportMeasuresCsv(history.measurements)).not.toContain(code);
  expect(exportDietCsv(history.days, catalog.diet as Parameters<typeof exportDietCsv>[1])).not.toContain(code);
  const share = buildPlanShare(state, { name: 'Meu plano', includeNotes: true, includeSched: true });
  expect(share.ok).toBe(true);
  if (share.ok) expect(share.text).not.toContain(code);
  expect(state.settings.notifications?.push?.code).toBe(code);
 });

 it('restaura sem ativar lembretes em outra instalação e mantém a inscrição local no mesmo aparelho', () => {
  const imported = stateWithPush();
  const raw = JSON.stringify({ app: 'treino12', v: 3, exportedAt: time, state: imported });
  const restored = restoredState(foundation(time), imported, raw, time);
  expect(restored.settings.notifications?.push).toBeUndefined();
  expect(transferableText(restored, foundation(time), time)).not.toContain(code);
  const local = stateWithPush();
  const sameDevice = restoredState(local, foundation(time), '{}', time);
  expect(sameDevice.settings.notifications?.push).toEqual(local.settings.notifications?.push);
 });

 it('aceita o formato anterior e rejeita código ou hora inválidos', () => {
  expect(() => validateState(foundation(time))).not.toThrow();
  const valid = stateWithPush();
  expect(() => validateState(valid)).not.toThrow();
  valid.settings.notifications!.push!.times.treino = '10:01';
  expect(() => validateState(valid)).toThrow();
  valid.settings.notifications!.push!.times.treino = '10:00';
  valid.settings.notifications!.push!.code = 'curto';
  expect(() => validateState(valid)).toThrow();
 });
});
