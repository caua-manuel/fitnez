import { describe, expect, it } from 'vitest';
import { exercicioFeito, pending, progress } from '../../src/domain/sessionFlow';
import { naProximaVez, pilulaPrescricao, prescricaoDetalhe } from '../../src/domain/treinoV2';
import { prescricaoTexto } from '../../src/domain/divisoes';
import { opcoesDeSaude, saudeParaOSexo } from '../../src/features/assistente/assistantText';

// T5.5, acabamentos com regra pura (um teste por item). As telas estão em tests/e2e/v2-t5-5.spec.ts.
const serie = (done: boolean, kind?: 'warm') => ({ kg: '20', reps: '10', done, ...(kind ? { kind } : {}) });

describe('T5.5 acabamentos', () => {
 it('4. uma regra só para "exercício feito": pelo menos 1 série de trabalho concluída (confirmação e Concluído)', () => {
  const rows = { a: [serie(true), serie(false), serie(false)], b: [serie(true, 'warm'), serie(false)], c: [] as ReturnType<typeof serie>[] };
  expect(exercicioFeito(rows.a)).toBe(true);
  expect(exercicioFeito(rows.b)).toBe(false); // só o aquecimento não conta
  expect(exercicioFeito(undefined)).toBe(false);
  // "Você fez 1 de 3 exercícios" na confirmação: o mesmo número do Concluído (antes, o "a" só contava com as 3 séries).
  expect(progress(['a', 'b', 'c'], rows, {})).toEqual({ done: 1, total: 3 });
  // A lista da confirmação continua dizendo o que faltou no exercício começado.
  expect(pending(['a'], rows, {})).toEqual([{ exId: 'a', reason: 'faltam 2 séries' }]);
 });

 it('5. treino cujo dia caiu antes do início do plano: "na próxima <dia>"', () => {
  // Começou na terça 08/12/2026; o treino da segunda ainda não foi feito.
  expect(naProximaVez([0], '2026-12-08', '2026-12-08')).toBe('na próxima segunda');
  // Começou no domingo: o sábado também caiu antes.
  expect(naProximaVez([5], '2026-12-13', '2026-12-13')).toBe('no próximo sábado');
  // Treino em dois dias, um ainda pela frente nesta semana: segue "ainda não feito" (null aqui).
  expect(naProximaVez([0, 3], '2026-12-08', '2026-12-08')).toBeNull();
  // O dia de hoje não caiu antes do início.
  expect(naProximaVez([1], '2026-12-08', '2026-12-08')).toBeNull();
  // Na semana seguinte, nada muda: o primeiro dia ficou para trás.
  expect(naProximaVez([0], '2026-12-15', '2026-12-08')).toBeNull();
  expect(naProximaVez([], '2026-12-08', '2026-12-08')).toBeNull();
 });

 it('6. "1 série", nunca "1 séries"', () => {
  expect(prescricaoTexto('1', null)).toBe('1 série');
  expect(prescricaoTexto('2', null)).toBe('2 séries');
  expect(pilulaPrescricao(1, '')).toBe('1 série');
  expect(prescricaoDetalhe(1, '')).toBe('1 série');
  expect(prescricaoDetalhe(3, '')).toBe('3 séries');
 });

 it('9. pergunta 6: grávida e amamentando só quando o sexo não é Masculino', () => {
  const chaves = (sex: unknown) => opcoesDeSaude(sex).map(([k]) => k);
  expect(chaves('m')).not.toContain('gestacao');
  expect(chaves('m')).not.toContain('amamentacao');
  expect(chaves('m')).toContain('menor18');
  for (const sex of ['f', 'nao_informar', undefined]) expect(chaves(sex)).toEqual(expect.arrayContaining(['gestacao', 'amamentacao']));
  // Marcou grávida e depois voltou e escolheu Masculino: a resposta escondida sai.
  expect(saudeParaOSexo(['gestacao', 'condicao'], 'm')).toEqual(['condicao']);
  expect(saudeParaOSexo(['gestacao'], 'f')).toEqual(['gestacao']);
 });
});
