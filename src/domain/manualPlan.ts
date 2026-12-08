import type { Exercise } from '../application/repository';
import { validatePrescription, type DraftErrors } from './exerciseDraft';
import { NOTA_UMA_OU_DUAS } from './divisoes';
import { exerciseSourceId } from './exerciseImages';
import { LIMITS } from './limits';
import { muscleGroupOf } from './muscleGroups';
import { DAYS_OPTIONS, distributeTrainingWeek, sessionLabel, splitFor, type DaysPerWeek, type Duration, type Experience, type GeneratedPlan, type Place, type SessionKey } from './onboarding';
import { ENGINE_EXERCISE_IDS, LOAD_LIMITED, orderClass, restFor, setsPattern, VOLUME, type Role } from './planEngine';

export const MANUAL_MAX_EXERCISES = 10;
/** Teto de exercícios por treino: 10 nas divisões prontas e no plano manual; nas divisões criadas pela pessoa, só o teto técnico (decisão do dono, 05/12/2026). */
export const maxExercises = (draft: { free?: boolean }) => draft.free ? LIMITS.sessionExercises : MANUAL_MAX_EXERCISES;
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
 /** Redesenho v2 (ADR 021), todos opcionais: nome mostrado, mínimo de séries ("1–2"), RIR do exercício, alternativas e nota. */
 name?: string;
 setsMin?: number;
 rir?: string;
 /** T5.4: o JSON da divisão não dá RIR a este exercício: ele não recebe o RIR da semana. */
 semRir?: true;
 alt?: string[];
 altNames?: string[];
 note?: string;
}
export interface ManualDay { name: string; type: ManualDayType; exercises: ManualExercise[]; focus?: string; optional?: boolean }
export interface ManualDraft {
 experience: Experience;
 duration: Duration;
 place: Place;
 days: ManualDay[];
 nextExercise: number;
 /** Redesenho v2: semana escolhida (índice do treino em cada dia, segunda = 0; null = livre). */
 week?: (number | null)[];
 /** Redesenho v2: divisão criada pela pessoa, sem limite de exercícios nem de treinos (decisão do dono, 05/12/2026). */
 free?: boolean;
 /** Redesenho v2: nome da divisão e de onde veio (id da divisão pronta, 'propria' ou 'plano'). */
 title?: string;
 origin?: string;
 /** Redesenho v2: exercícios que a pessoa criou na Biblioteca, ainda fora do catálogo. */
 custom?: Record<string, Exercise>;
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
 if (!target || target.exercises.length >= maxExercises(draft) || !Object.hasOwn(catalog, sourceId)) return draft;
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
  || (sameDay ? to === from || to === target.length : target.length >= maxExercises(draft))) return draft;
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
 return withV2Fields(exercise, item);
}

/** Campos do redesenho v2 (ADR 021) copiados do item para o exercício do plano. */
function withV2Fields(exercise: Exercise, item: ManualExercise): Exercise {
 if (item.name?.trim()) exercise.n = item.name.trim();
 if (item.rir) exercise.rir = item.rir; else delete exercise.rir;
 if (item.semRir) exercise.semRir = true; else delete exercise.semRir;
 if (item.note) exercise.nota = item.note; else delete exercise.nota;
 delete exercise.alt;
 if (item.setsMin !== undefined && item.setsMin < Math.max(...exercise.s)) {
  exercise.smin = item.setsMin;
  if (!(exercise.t ?? '').includes(NOTA_UMA_OU_DUAS)) exercise.t = exercise.t ? `${NOTA_UMA_OU_DUAS} ${exercise.t}` : NOTA_UMA_OU_DUAS;
 } else delete exercise.smin;
 return exercise;
}

export function validateManualDraft(draft: ManualDraft, catalog: ExerciseCatalog) {
 const names = draft.days.map(day => day.name.trim().toLocaleLowerCase('pt-BR'));
 return {
  days: draft.free ? (draft.days.length >= 1 && draft.days.length <= LIMITS.sessions ? '' : 'Crie ao menos um treino.')
   : DAYS_OPTIONS.includes(draft.days.length as DaysPerWeek) ? '' : 'Escolha de 2 a 6 dias.',
  names: draft.days.map((day, i) => {
   if (!names[i]) return 'Informe o nome do treino.';
   if (day.name.trim().length > MANUAL_DAY_NAME_MAX) return `Use no máximo ${MANUAL_DAY_NAME_MAX} caracteres.`;
   if (names.indexOf(names[i]) !== names.lastIndexOf(names[i])) return 'Use um nome diferente para cada treino.';
   if (!Object.hasOwn(MANUAL_DAY_TYPES, day.type)) return 'Escolha o tipo do treino.';
   return '';
  }),
  exercises: draft.days.map(day => {
   if (!day.exercises.length) return `Escolha ao menos um exercício em ${day.name.trim()}`;
   if (day.exercises.length > maxExercises(draft)) return `Escolha até ${maxExercises(draft)} exercícios em ${day.name.trim()}.`;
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
   const exercise = manualPrescription(draft, item, catalog);
   // Alternativas do JSON entram no catálogo com a mesma prescrição, para o "Trocar" mostrá-las primeiro.
   const alt = (item.alt ?? []).filter(a => Object.hasOwn(catalog, a) && a !== item.sourceId).map(a => {
    const altSource = exerciseSourceId(a);
    const altId = exerciseId(/^[a-z0-9_][a-z0-9_-]{0,19}$/.test(altSource) ? `-${altSource}` : '');
    plan.ex[altId] = manualPrescription(draft, { key: item.key, sourceId: a, prescription: item.prescription, rir: item.rir, ...(item.semRir ? { semRir: true as const } : {}) }, catalog);
    return altId;
   });
   if (alt.length) exercise.alt = alt;
   plan.ex[id] = exercise;
   return id;
  });
  plan.sess[id] = { name: day.name.trim(), sub: day.focus?.trim() || MANUAL_DAY_TYPES[day.type], ex: ids };
  plan.order.push(id);
 }
 return plan;
}

export function manualSchedule(draft: ManualDraft, sessions = draft.days.map((_, i) => String(i))) {
 if (draft.week?.length === 7) return draft.week.map(i => i !== null && sessions[i] !== undefined ? { k: 'gym', s: sessions[i] } : { k: 'rest' });
 const type = new Map(sessions.map((id, i) => [id, draft.days[i].type]));
 const isLeg = (id: string) => type.get(id) === 'pernas';
 const hasLegs = (id: string) => isLeg(id) || type.get(id) === 'inteiro';
 return distributeTrainingWeek(Array(7).fill(null), sessions, isLeg, hasLegs).sched;
}
