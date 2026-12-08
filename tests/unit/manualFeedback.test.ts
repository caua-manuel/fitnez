import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import seed from '../../data/plan.json';
import { addManualExercise, createManualDraft, editManualPrescription } from '../../src/domain/manualPlan';
import { MANUAL_FEEDBACK_TEXT, manualFeedback } from '../../src/domain/manualFeedback';
import { GROUP_RANGES } from '../../src/domain/weeklySets';

const catalog = seed.plan.ex;

describe('feedback do plano manual', () => {
 it('usa literalmente os sete textos e marcadores da especificação', () => {
  const spec = readFileSync(new URL('../../docs/especificacoes/montar-proprio-plano.md', import.meta.url), 'utf8');
  const section = spec.split('## 3.')[1].split('## 4.')[0];
  const lines = [...section.matchAll(/^- \*\*[^*]+\*\* "(.*)"\r?$/gm)].map(match => match[1]);
  expect(lines).toHaveLength(7);
  expect(Object.values(MANUAL_FEEDBACK_TEXT)).toEqual(lines);
 });
 it.each(['nunca', 'iniciante', 'intermediario'] as const)('classifica os limites inclusive para %s', experience => {
  const [min, max] = GROUP_RANGES[experience].big;
  const volume = (sets: number) => {
   let draft = createManualDraft(experience, 'medio', 2);
   for (let left = sets; left > 0; left -= 12) {
    draft = addManualExercise(draft, 0, 'supino', catalog);
    const index = draft.days[0].exercises.length - 1;
    draft = editManualPrescription(draft, 0, index, Array(3).fill(String(Math.min(left, 12))), ['8', '8', '8']).draft;
   }
   return manualFeedback(draft, catalog);
  };
  expect([0, min - 1, min, max, max + 1].map(n => volume(n).volume.find(row => row.group === 'peito')?.status))
   .toEqual(['ausente', 'abaixo', 'dentro', 'dentro', 'acima']);
  expect(volume(0).volume.map(row => row.group)).not.toContain('core');
  expect(volume(min - 1).warnings).toContainEqual({
   kind: 'abaixo', text: `Peito: ${min - 1} séries na semana, abaixo das ${min} a ${max} indicadas para você. Para chegar lá, some 1 série nesse grupo.`, // T5.5: "1 série"
  });
 });
 it('detecta dias seguidos inclusive domingo e segunda, com seis dias, e fica vazio em dois dias distribuídos', () => {
  const populated = (days: 2 | 6) => {
   let draft = createManualDraft('iniciante', 'medio', days);
   for (let day = 0; day < days; day++) draft = addManualExercise(draft, day, 'supino', catalog);
   return draft;
  };
  expect(manualFeedback(populated(2), catalog).warnings.some(w => w.kind === 'seguidos')).toBe(false);
  expect(manualFeedback(populated(6), catalog).warnings.some(w => w.kind === 'seguidos')).toBe(true);
  const sunday = [{ k: 'gym', s: '0' }, ...Array.from({ length: 5 }, () => ({ k: 'rest' })), { k: 'gym', s: '5' }];
  const draft = populated(6);
  expect(manualFeedback(draft, catalog, sunday).warnings).toContainEqual({
   kind: 'seguidos', text: `Peito aparece em ${draft.days[5].name} e ${draft.days[0].name}, dias seguidos. Se puder, deixe um dia livre entre os dois ou mude um deles de dia.`,
  });
 });
 it('avisa de isolador antes de composto, core fora do fim e duplicatas', () => {
  let draft = createManualDraft('iniciante', 'medio', 2);
  for (const id of ['cruc', 'supino', 'prancha', 'remada_a', 'supino']) draft = addManualExercise(draft, 0, id, catalog);
  const { warnings } = manualFeedback(draft, catalog);
  expect(warnings.filter(w => w.kind === 'ordem').some(w => w.text.includes(catalog.cruc.n))).toBe(true);
  expect(warnings.filter(w => w.kind === 'ordem').some(w => w.text.includes(catalog.prancha.n))).toBe(true);
  expect(warnings.filter(w => w.kind === 'repetido')).toHaveLength(1);
 });
 it('avisa com dez exercícios no curto e cabe no longo com cinco', () => {
  const put = (count: number, duration: 'curto' | 'longo') => {
   let draft = createManualDraft('intermediario', duration, 2);
   for (let i = 0; i < count; i++) draft = addManualExercise(draft, 0, 'supino', catalog);
   return manualFeedback(draft, catalog).warnings.some(w => w.kind === 'longo');
  };
  expect(put(10, 'curto')).toBe(true);
  expect(put(5, 'longo')).toBe(false);
 });
});
