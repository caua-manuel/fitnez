import { describe, expect, it } from 'vitest';
import type { OnboardingAnswers, SafetyAnswer } from '../../src/domain/onboarding';
import { defaultAnswers, TRANSTORNO_MAX_DAYS } from '../../src/domain/onboarding';
import { manualExerciseAllowed, manualSafety } from '../../src/domain/manualSafety';

const answers = (safety: SafetyAnswer[], body?: OnboardingAnswers['body']): OnboardingAnswers => ({
 ...defaultAnswers(), experience: 'intermediario', safety, body,
});

describe('segurança do plano manual', () => {
 it.each(['menor18', 'amamentacao', 'condicao'] as const)('aplica o perfil de nunca treinou em %s', flag => {
  const input = answers([flag]);
  expect(manualSafety(input)).toMatchObject({ blocked: null, experience: 'nunca', warnings: [flag], durations: ['curto', 'medio'] });
  expect(manualSafety(input).requiresClearance).toBe(flag !== 'menor18');
  expect(manualExerciseAllowed('supino', input)).toBe(true);
  expect(manualExerciseAllowed('nordic', input)).toBe(false);
 });
 it('limita transtorno aos dias e tempos já definidos', () => {
  expect(manualSafety(answers(['transtorno']))).toMatchObject({
   blocked: null, maxDays: TRANSTORNO_MAX_DAYS, durations: ['curto', 'medio'], hideDietNumbers: true, dietTargetsDisabled: true,
  });
 });
 it('bloqueia gestação e idade abaixo de 14, mesmo com outras respostas preenchidas', () => {
  expect(manualSafety(answers(['condicao', 'gestacao'], { age: 29 })).blocked).toBe('gestacao');
  expect(manualSafety(answers(['nenhum'], { age: 13 })).blocked).toBe('menor14');
  expect(manualSafety(answers(['nenhum'], { age: 14 }))).toMatchObject({ blocked: null, experience: 'nunca', warnings: ['menor18'] });
 });
 it('ordena os avisos existentes de segurança e reusa a avaliação do IMC', () => {
  expect(manualSafety(answers(['transtorno', 'condicao', 'amamentacao', 'menor18'])).warnings)
   .toEqual(['menor18', 'amamentacao', 'condicao', 'transtorno']);
  expect(manualSafety({ ...answers(['nenhum'], { age: 30, weightKg: 47, heightCm: 170 }), goal: 'perder' }).warnings)
   .toEqual(['imc-baixo']);
 });
});
