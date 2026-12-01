import type { Exercise } from '../application/repository';
import { validatePrescription, type DraftErrors } from './exerciseDraft';
import { exerciseSourceId } from './exerciseImages';
import { muscleGroupOf } from './muscleGroups';
import { DAYS_OPTIONS, distributeTrainingWeek, sessionLabel, splitFor, type DaysPerWeek, type Duration, type Experience, type GeneratedPlan, type Place, type SessionKey } from './onboarding';
import { ENGINE_EXERCISE_IDS, LOAD_LIMITED, orderClass, restFor, setsPattern, VOLUME, type Role } from './planEngine';

export const MANUAL_MAX_EXERCISES = 10;
export const MANUAL_DAY_NAME_MAX = 24;
export const MANUAL_DAY_TYPES = {
 inteiro: 'Corpo inteiro', superior: 'Superior', pernas: 'Pernas', empurrar: 'Empurrar', puxar: 'Puxar', outro: 'Outro',
} as const;
export type ManualDayType = keyof typeof MANUAL_DAY_TYPES;
export type ExerciseCatalog = Readonly<Record<string, Exercise>>;
export interface ManualExercise {
 key: number;
 sourceId: string;
 prescription?: { sets: number[]; reps: string[] };
}
export interface ManualDay { name: string; type: ManualDayType; exercises: ManualExercise[] }
export interface ManualDraft {
 experience: Experience;
 duration: Duration;
 place: Place;
 days: ManualDay[];
 nextExercise: number;
}

const DAY_TYPES: Record<SessionKey, ManualDayType> = {
 CIA: 'inteiro', CIB: 'inteiro', SUPA: 'superior', SUPB: 'superior', PERA: 'pernas', PERB: 'pernas',
 EMP: 'empurrar', EMP2: 'empurrar', PUX: 'puxar', PUX2: 'puxar',
};

function suggestedDays(days: DaysPerWeek, experience: Experience): ManualDay[] {
 const names = new Set<string>();
 return splitFor(days, experience).map(key => {
  const type = DAY_TYPES[key];
  const base = sessionLabel(key, days).name;
  const name = names.has(base) ? `${MANUAL_DAY_TYPES[type]} C` : base;
  names.add(name);
  return { name, type, exercises: [] };
 });
}

export function createManualDraft(experience: Experience, duration: Duration, days: DaysPerWeek = 3, place: Place = 'academia'): ManualDraft {
 return { experience, duration, place, days: suggestedDays(days, experience), nextExercise: 1 };
}

export function resizeManualDraft(draft: ManualDraft, count: DaysPerWeek): ManualDraft {
 if (count === draft.days.length || !DAYS_OPTIONS.includes(count)) return draft;
 const suggestions = suggestedDays(count, draft.experience);
 const previous = suggestedDays(draft.days.length as DaysPerWeek, draft.experience);
 return { ...draft, days: suggestions.map((day, i) => {
  const saved = draft.days[i];
  if (!saved) return day;
  if (saved.exercises.length) return saved;
  return {
   name: previous[i].name === saved.name ? day.name : saved.name,
   type: previous[i].type === saved.type ? day.type : saved.type,
   exercises: saved.exercises,
  };
 }) };
}

function changeDay(draft: ManualDraft, index: number, update: (day: ManualDay) => ManualDay): ManualDraft {
 if (!draft.days[index]) return draft;
 return { ...draft, days: draft.days.map((day, i) => i === index ? update(day) : day) };
}

export function updateManualDay(draft: ManualDraft, index: number, changes: Partial<Pick<ManualDay, 'name' | 'type'>>): ManualDraft {
 return changeDay(draft, index, day => ({ ...day, ...changes }));
}

export function addManualExercise(draft: ManualDraft, day: number, sourceId: string, catalog: ExerciseCatalog): ManualDraft {
 const target = draft.days[day];
 if (!target || target.exercises.length >= MANUAL_MAX_EXERCISES || !Object.hasOwn(catalog, sourceId)) return draft;
 const next = changeDay(draft, day, d => ({ ...d, exercises: [...d.exercises, { key: draft.nextExercise, sourceId }] }));
 return { ...next, nextExercise: draft.nextExercise + 1 };
}

export function removeManualExercise(draft: ManualDraft, day: number, index: number): ManualDraft {
 if (!draft.days[day]?.exercises[index]) return draft;
 return changeDay(draft, day, d => ({ ...d, exercises: d.exercises.filter((_, i) => i !== index) }));
}

export function moveManualExercise(draft: ManualDraft, fromDay: number, from: number, toDay: number, to: number): ManualDraft {
 const exercise = draft.days[fromDay]?.exercises[from];
 const target = draft.days[toDay]?.exercises;
 const sameDay = fromDay === toDay;
 if (!exercise || !target || !Number.isInteger(to) || to < 0 || to > target.length
  || (sameDay ? to === from || to === target.length : target.length >= MANUAL_MAX_EXERCISES)) return draft;
 return changeDay(removeManualExercise(draft, fromDay, from), toDay, day => {
  const exercises = [...day.exercises];
  exercises.splice(to, 0, exercise);
  return { ...day, exercises };
 });
}

export function editManualPrescription(draft: ManualDraft, day: number, index: number, sets: readonly string[], reps: readonly string[]): { draft: ManualDraft; errors: DraftErrors } {
 if (!draft.days[day]?.exercises[index] || sets.length !== 3 || reps.length !== 3) return { draft, errors: {} };
 const validated = validatePrescription(sets, reps);
 if (Object.keys(validated.errors).length) return { draft, errors: validated.errors };
 return {
  draft: changeDay(draft, day, d => ({
   ...d,
   exercises: d.exercises.map((exercise, i) => i === index ? { ...exercise, prescription: { sets: validated.sets, reps: validated.reps } } : exercise),
  })),
  errors: {},
 };
}

export function manualRole(id: string, exercise: Exercise): Role {
 const source = exerciseSourceId(id);
 if (muscleGroupOf(id, exercise) === 'core' || orderClass(source) === 2) return 'core';
 return orderClass(source) === 0 && ENGINE_EXERCISE_IDS.includes(source) ? 'principal' : 'acessorio';
}

export function manualPrescription(draft: ManualDraft, item: ManualExercise, catalog: ExerciseCatalog): Exercise {
 const { sourceId } = item;
 const source = exerciseSourceId(sourceId);
 const base = catalog[sourceId];
 const { experience, duration } = draft;
 const role = manualRole(sourceId, base);
 const volume = VOLUME[experience];
 const principal = role === 'principal';
 const defaultSets = principal ? volume.ps : volume.as;
 const keepCatalogReps = (base.m !== 'kg' && base.m !== 'bw') || LOAD_LIMITED.has(source);
 const defaultReps = keepCatalogReps ? base.r : principal ? volume.pr : volume.ar;
 const unit = !keepCatalogReps && /\spor (lado|perna)\s*$/.exec(base.r[0] ?? '')?.[1];
 const exercise: Exercise = {
  ...base,
  g: muscleGroupOf(sourceId, base) ?? '',
  s: item.prescription ? [...item.prescription.sets] : setsPattern(experience, role, defaultSets[0]),
  r: item.prescription ? [...item.prescription.reps] : [0, 1, 2].map(i => defaultReps[i] ?? defaultReps[0] ?? (principal ? volume.pr[i] : volume.ar[i])),
  rest: restFor(source, base, role, experience, duration),
 };
 if (unit && !/^Repetições por /.test(exercise.t ?? '')) exercise.t = `Repetições por ${unit}.${exercise.t ? ` ${exercise.t}` : ''}`;
 return exercise;
}

export function validateManualDraft(draft: ManualDraft, catalog: ExerciseCatalog) {
 const names = draft.days.map(day => day.name.trim().toLocaleLowerCase('pt-BR'));
 return {
  days: DAYS_OPTIONS.includes(draft.days.length as DaysPerWeek) ? '' : 'Escolha de 2 a 6 dias.',
  names: draft.days.map((day, i) => {
   if (!names[i]) return 'Informe o nome do treino.';
   if (day.name.trim().length > MANUAL_DAY_NAME_MAX) return `Use no máximo ${MANUAL_DAY_NAME_MAX} caracteres.`;
   if (names.indexOf(names[i]) !== names.lastIndexOf(names[i])) return 'Use um nome diferente para cada treino.';
   if (!Object.hasOwn(MANUAL_DAY_TYPES, day.type)) return 'Escolha o tipo do treino.';
   return '';
  }),
  exercises: draft.days.map(day => {
   if (!day.exercises.length) return `Escolha ao menos um exercício em ${day.name.trim()}`;
   if (day.exercises.length > MANUAL_MAX_EXERCISES) return `Escolha até ${MANUAL_MAX_EXERCISES} exercícios em ${day.name.trim()}.`;
   if (day.exercises.some(item => !Object.hasOwn(catalog, item.sourceId))) return `Há um exercício indisponível em ${day.name.trim()}.`;
   return '';
  }),
 };
}

function availableId(prefix: string, reserved: Iterable<string>) {
 const taken = new Set(reserved);
 let n = 0;
 return (suffix = '') => {
  let id: string;
  do { id = `${prefix}-${++n}${suffix}`; } while (taken.has(id));
  return id;
 };
}

export function manualPlanForMerge(draft: ManualDraft, catalog: ExerciseCatalog, reserved?: { exercises: Iterable<string>; sessions: Iterable<string> }): GeneratedPlan['plan'] {
 const errors = validateManualDraft(draft, catalog);
 const error = [errors.days, ...errors.names, ...errors.exercises].find(Boolean);
 if (error) throw new Error(error);
 const exerciseId = availableId('manual-ex', [...Object.keys(catalog), ...(reserved?.exercises ?? [])]);
 const sessionId = availableId('manual-treino', reserved?.sessions ?? []);
 const plan: GeneratedPlan['plan'] = { ex: {}, sess: {}, order: [] };
 for (const day of draft.days) {
  const id = sessionId();
  const ids = day.exercises.map(item => {
   const source = exerciseSourceId(item.sourceId);
   const suffix = /^[a-z0-9_][a-z0-9_-]{0,19}$/.test(source) ? `-${source}` : '';
   const id = exerciseId(suffix);
   plan.ex[id] = manualPrescription(draft, item, catalog);
   return id;
  });
  plan.sess[id] = { name: day.name.trim(), sub: MANUAL_DAY_TYPES[day.type], ex: ids };
  plan.order.push(id);
 }
 return plan;
}

export function manualSchedule(draft: ManualDraft, sessions = draft.days.map((_, i) => String(i))) {
 const type = new Map(sessions.map((id, i) => [id, draft.days[i].type]));
 const isLeg = (id: string) => type.get(id) === 'pernas';
 const hasLegs = (id: string) => isLeg(id) || type.get(id) === 'inteiro';
 return distributeTrainingWeek(Array(7).fill(null), sessions, isLeg, hasLegs).sched;
}
