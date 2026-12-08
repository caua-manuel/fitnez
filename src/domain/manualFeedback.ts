import type { Exercise, Payload, Session } from '../application/repository';
import { exerciseImageId, exerciseSourceId } from './exerciseImages';
import { manualPrescription, manualRole, manualSchedule } from './manualPlan';
import type { ExerciseCatalog, ManualDraft } from './manualPlan';
import { GROUP_LABEL, MUSCLE_GROUPS, muscleGroupOf, type MuscleGroup } from './muscleGroups';
import { DURATION_MAX_MIN, estimateMinutes, orderClass, type Role } from './planEngine';
import { GROUP_STATUS_TEXT, groupRange, plannedSetsByGroup } from './weeklySets';

export const MANUAL_FEEDBACK_TEXT = {
 ausente: '{G} ainda não aparece na semana. Se quiser treinar esse grupo, adicione um exercício de {G} em qualquer dia.',
 abaixo: '{G}: {n} séries na semana, abaixo das {min} a {max} indicadas para você. Para chegar lá, some {min-n} séries nesse grupo.',
 acima: '{G}: {n} séries na semana, acima das {min} a {max} indicadas. Tire {n-max} séries para recuperar melhor.',
 seguidos: '{G} aparece em {dia1} e {dia2}, dias seguidos. Se puder, deixe um dia livre entre os dois ou mude um deles de dia.',
 ordem: 'No treino {nome}, {isolador} vem antes de {composto}. Comece pelo exercício que usa mais músculos: mova {composto} para antes.',
 longo: 'O treino {nome} deve levar cerca de {n} min, mais que os {t} min que você escolheu. Tire um exercício ou algumas séries.',
 repetido: '{exercício} aparece mais de uma vez no treino {nome}. Troque um deles por outro do mesmo grupo ou remova um.',
} as const;

type WarningKind = keyof typeof MANUAL_FEEDBACK_TEXT;
export type VolumeStatus = 'ausente' | 'abaixo' | 'dentro' | 'acima';
export const VOLUME_STATUS_LABEL: Record<VolumeStatus, string> = { ...GROUP_STATUS_TEXT, ausente: 'Ausente' };
export interface VolumeRow { group: MuscleGroup; label: string; sets: number; min: number; max: number; status: VolumeStatus }
export interface ManualFeedback { volume: VolumeRow[]; warnings: { kind: WarningKind; text: string }[] }

export function manualFeedback(draft: ManualDraft, catalog: ExerciseCatalog, sched: readonly Payload[] = manualSchedule(draft)): ManualFeedback {
 const warnings: ManualFeedback['warnings'] = [];
 const warn = (kind: WarningKind, variables: Record<string, string | number>) => {
  // T5.5: "1 série", nunca "1 séries" (n, min-n ou n-max podem dar 1).
  const text = MANUAL_FEEDBACK_TEXT[kind].replace(/\{([^}]+)\}/g, (_, key: string) => String(variables[key])).replace(/(^|[^\d,.])1 séries/g, '$11 série');
  warnings.push({ kind, text });
 };
 const ex: Record<string, Exercise> = {};
 const sess: Record<string, Session> = {};
 const groupsByDay = new Map<string, Set<MuscleGroup>>();
 draft.days.forEach((day, index) => {
  const name = day.name.trim();
  const session: Session = { name, ex: [] };
  sess[index] = session;
  const groups = new Set<MuscleGroup>();
  groupsByDay.set(String(index), groups);
  const items = day.exercises.filter(item => Object.hasOwn(catalog, item.sourceId));
  const seen = new Set<string>(), repeated = new Set<string>();
  const ids: string[] = [];
  const roles: Record<string, Role> = {};
  const prescriptions: Exercise[] = [];
  const prior: (string | undefined)[] = [];
  for (const item of items) {
   const id = item.sourceId;
   const exercise = catalog[id];
   const prescription = manualPrescription(draft, item, catalog);
   const instance = String(item.key);
   ex[instance] = prescription;
   session.ex.push(instance);
   const group = muscleGroupOf(id, exercise);
   if (group && group !== 'core') groups.add(group);
   const identity = exerciseImageId(id);
   if (seen.has(identity) && !repeated.has(identity)) {
    warn('repetido', { exercício: exercise.n, nome: name });
    repeated.add(identity);
   }
   seen.add(identity);
   const order = group === 'core' ? 2 : orderClass(exerciseSourceId(id));
   const before = prior[2] ?? (order === 0 ? prior[1] : undefined);
   if (order < 2 && before) warn('ordem', { nome: name, isolador: before, composto: exercise.n });
   prior[order] ??= exercise.n;
   ids.push(id);
   roles[id] = manualRole(id, exercise);
   prescriptions.push(prescription);
  }
  if (ids.length) {
   const { experience, duration, place } = draft;
   const limit = DURATION_MAX_MIN[duration];
   const minutes = estimateMinutes(ids, {}, roles, catalog, experience, duration, place, 'normal', prescriptions);
   if (minutes > limit) warn('longo', { nome: name, n: minutes, t: limit });
  }
 });
 const planned = plannedSetsByGroup({ ex, sess }, sched, 0);
 const volume = MUSCLE_GROUPS.flatMap((group): VolumeRow[] => {
  const range = groupRange(group, draft.experience);
  if (!range) return [];
  const { min, max } = range;
  const sets = planned[group] ?? 0;
  const label = GROUP_LABEL[group];
  const status = sets === 0 ? 'ausente' : sets < min ? 'abaixo' : sets > max ? 'acima' : 'dentro';
  if (status !== 'dentro') warn(status, { G: label, n: sets, min, max, 'min-n': min - sets, 'n-max': sets - max });
  return [{ group, label, sets, min, max, status }];
 });
 if (draft.days.length > 2) sched.forEach((day, index) => {
  const next = sched[(index + 1) % sched.length];
  if (day.k !== 'gym' || next?.k !== 'gym' || typeof day.s !== 'string' || typeof next.s !== 'string') return;
  const a = groupsByDay.get(day.s), b = groupsByDay.get(next.s);
  if (!a || !b) return;
  for (const group of a) if (b.has(group)) warn('seguidos', { G: GROUP_LABEL[group], dia1: sess[day.s].name, dia2: sess[next.s].name });
 });
 return { volume, warnings };
}
