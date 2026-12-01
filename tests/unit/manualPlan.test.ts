import { describe, expect, it } from 'vitest';
import seed from '../../data/plan.json';
import { addManualExercise, createManualDraft, editManualPrescription, manualPlanForMerge, manualPrescription, moveManualExercise, removeManualExercise, resizeManualDraft, updateManualDay, validateManualDraft } from '../../src/domain/manualPlan';
import { setsPattern, VOLUME } from '../../src/domain/planEngine';

const catalog = seed.plan.ex;
const start = () => createManualDraft('iniciante', 'medio', 2);

describe('rascunho de treino manual', () => {
 it('sinaliza dias vazios, nomes vazios, longos e repetidos', () => {
  const draft = start();
  expect(validateManualDraft(draft, catalog).exercises[0]).toBe('Escolha ao menos um exercício em Corpo inteiro A');
  expect(validateManualDraft(updateManualDay(draft, 0, { name: ' ' }), catalog).names[0]).toBeTruthy();
  expect(validateManualDraft(updateManualDay(draft, 0, { name: 'a'.repeat(25) }), catalog).names[0]).toBeTruthy();
  expect(validateManualDraft(updateManualDay(draft, 0, { name: ' corpo inteiro b ' }), catalog).names[0]).toBeTruthy();
  expect(createManualDraft('nunca', 'medio', 3).days.map(day => day.name)).toEqual(['Corpo inteiro A', 'Corpo inteiro B', 'Corpo inteiro C']);
 });
 it('sugere a prescrição do motor e aceita as mesmas edições do editor', () => {
  const draft = addManualExercise(start(), 0, 'supino', catalog);
  const occurrence = draft.days[0].exercises[0];
  const first = manualPrescription(draft, occurrence, catalog);
  expect(first.s).toEqual(setsPattern('iniciante', 'principal', VOLUME.iniciante.ps[0]));
  expect(first.rest).toBe(120);
  expect(editManualPrescription(draft, 0, 0, ['0', '13', 'a'], ['', 'a'.repeat(25), '8']).errors)
   .toEqual(expect.objectContaining({ sets0: expect.any(String), sets1: expect.any(String), reps0: expect.any(String), reps1: expect.any(String) }));
  const valid = editManualPrescription(draft, 0, 0, ['4', '5', '6'], ['8-10', '6', '5']);
  expect(valid.errors).toEqual({});
  expect(manualPrescription(valid.draft, valid.draft.days[0].exercises[0], catalog)).toMatchObject({ s: [4, 5, 6], r: ['8–10', '6', '5'] });
  expect(manualPrescription(draft, occurrence, catalog)).toEqual(first);
 });
 it('move por índice, preserva as ocorrências e limita a dez exercícios por dia', () => {
  let draft = start();
  for (const id of ['supino', 'agach', 'prancha']) draft = addManualExercise(draft, 0, id, catalog);
  expect(moveManualExercise(draft, 0, 0, 0, 2).days[0].exercises).toEqual([draft.days[0].exercises[1], draft.days[0].exercises[2], draft.days[0].exercises[0]]);
  expect(moveManualExercise(draft, 0, 0, 1, 0).days[1].exercises).toEqual([draft.days[0].exercises[0]]);
  expect(removeManualExercise(draft, 0, 1).days[0].exercises).toHaveLength(2);
  expect(resizeManualDraft(draft, 6).days[0]).toEqual(draft.days[0]);
  for (let i = 0; i < 11; i++) draft = addManualExercise(draft, 0, 'supino', catalog);
  expect(draft.days[0].exercises).toHaveLength(10);
 });
 it('converte cada ocorrência sem sobrescrever IDs, na ordem escolhida', () => {
  let draft = addManualExercise(addManualExercise(start(), 0, 'supino', catalog), 0, 'supino', catalog);
  draft = addManualExercise(draft, 1, 'agach', catalog);
  draft = editManualPrescription(draft, 0, 1, ['7', '7', '7'], ['8', '8', '8']).draft;
  const generated = manualPlanForMerge(draft, catalog, { exercises: ['manual-ex-1-supino'], sessions: ['manual-treino-1'] });
  expect(generated.order).toEqual(['manual-treino-2', 'manual-treino-3']);
  const day = generated.sess[generated.order[0]];
  expect(day.ex).toEqual(['manual-ex-2-supino', 'manual-ex-3-supino']);
  expect(generated.ex[day.ex[0]].n).toBe(generated.ex[day.ex[1]].n);
  expect(generated.ex[day.ex[1]].s).toEqual([7, 7, 7]);
  expect(() => manualPlanForMerge(start(), catalog)).toThrow('Escolha ao menos um exercício');
 });
});
