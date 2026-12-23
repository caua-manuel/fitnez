import type { DayRecord, Exercise, StateV3, WorkoutMeta } from '../../../application/repository';
import { isLower, muscleGroupOf } from '../../../domain/muscleGroups';
import { suggestNext } from '../../../domain/progression';
import { skipExercise } from '../../../domain/sessionFlow';
import { lastWorkingSession, placeholderFor, workingHistory } from '../../../domain/setPlaceholder';
import { exercisesWithSwaps, swapPrescription } from '../../../domain/swap';
import { warmupSets } from '../../../domain/warmup';
import { FREE_SESSION_ID } from '../../../domain/weekStreak';
import { countDoneSets, parseNumber, sessionVolume, setsForWeek } from '../../../domain/workout';
import type { SetEntry } from '../../../domain/workout';
import { getWorkout, upsertWorkout } from '../../../domain/workoutRecord';
import { freeExercises } from '../util';

// Registro do treino em andamento (issue #27): as contas e a gravação que a lista e o "série por série" dividem.
export type Linhas = Record<string, SetEntry[]>;
export type Fluxo = { skipped: string[]; later: string[] };
export const DEFAULT_REST = 90;
export const weighted = (ex: Exercise) => ex.m === 'kg' || ex.m === 'kgs';
export const hasKgField = (ex: Exercise) => ex.m === 'kg' || ex.m === 'kgs' || ex.m === 'bw';

/** Sugestão, "Antes" e aquecimento sugerido de um exercício no dia (tudo do domínio). */
export function exContext(state: StateV3, exIds: string[], exId: string, day: string, week: number) {
 const plan = state.catalog.plan, days = state.history.days, ex = plan.ex[exId]!;
 const suggestion = suggestNext({ ex, week, history: workingHistory(days, exId, day), lower: isLower(muscleGroupOf(exId, ex)) });
 const previous = lastWorkingSession(days, exId, day)?.sets ?? [];
 const base = placeholderFor({ ex, week, suggestion, previous, today: [], index: 0 }).kg;
 const pos = exIds.indexOf(exId);
 const earlier = exIds.slice(0, pos < 0 ? 0 : pos).filter(e => plan.ex[e]).map(e => ({ id: e, ex: plan.ex[e]! }));
 const warm = warmupSets({ exId, ex, baseKg: base === null ? null : parseNumber(base), earlier });
 return { suggestion, previous, warm };
}

/** Séries previstas hoje (com troca, as séries do original). */
export function plannedSets(state: StateV3, day: string, exId: string, week: number): number {
 const plan = state.catalog.plan, swaps = (state.history.days[day]?.swaps ?? {}) as Record<string, string>;
 const from = Object.keys(swaps).find(k => swaps[k] === exId);
 return from && plan.ex[from] ? swapPrescription(plan.ex[from]!, plan.ex[exId]!, week).sets : setsForWeek(plan.ex[exId]!, week).sets;
}

export function freshRows(state: StateV3, exIds: string[], exId: string, day: string, week: number): SetEntry[] {
 const warm = exContext(state, exIds, exId, day, week).warm.map((): SetEntry => ({ kg: '', reps: '', done: false, kind: 'warm' }));
 return [...warm, ...Array.from({ length: plannedSets(state, day, exId, week) }, () => ({ kg: '', reps: '', done: false }))];
}

export function initialRows(state: StateV3, exIds: string[], day: string, week: number): Record<string, SetEntry[]> {
 const rec = state.history.days[day];
 const out: Record<string, SetEntry[]> = {};
 for (const exId of exIds) {
  const saved = rec?.log?.[exId];
  if (Array.isArray(saved) && saved.length > 0) out[exId] = saved.map(r => ({ kg: String(r.kg ?? ''), reps: String(r.reps ?? ''), done: r.done === true, ...(r.kind === 'warm' ? { kind: 'warm' as const } : {}), ...(r.skip === true ? { skip: true as const } : {}) }));
  else out[exId] = freshRows(state, exIds, exId, day, week);
 }
 return out;
}

export const dayExIds = (state: StateV3, id: string, day: string, picked?: string) => id === FREE_SESSION_ID ? freeExercises(state, day, picked) : exercisesWithSwaps(state.catalog.plan.sess[id]?.ex ?? [], state.history.days[day]).filter(e => state.catalog.plan.ex[e]);

/** Grava as linhas do treino `id` no dia, sem tocar nos outros treinos nem nos outros exercícios. */
export function gravarTreino(rec: DayRecord, { state, id, day, week, exIds, rows, flow, startedAt, finishedAt, reshaped }: {
 state: StateV3; id: string; day: string; week: number; exIds: readonly string[]; rows: Linhas; flow: Fluxo; startedAt: number; /** Só ao concluir. */ finishedAt?: number; reshaped?: ReadonlySet<string>;
}): DayRecord {
 const finish = finishedAt !== undefined, free = id === FREE_SESSION_ID;
 const log = { ...(rec.log ?? {}) };
 for (const e of exIds) {
  const r = rows[e] ?? [];
  if (r.some(s => s.done || s.skip || s.kg !== '' || s.reps !== '') || r.length !== plannedSets(state, day, e, week) || log[e] || reshaped?.has(e) || flow.skipped.includes(e) || flow.later.includes(e)) log[e] = r.map(s => ({ ...s }));
 }
 const entries = exIds.map(e => rows[e] ?? []), prev = getWorkout(rec, id);
 const meta: WorkoutMeta = { ...prev, ...flow, sessionId: id, startedAt: prev?.startedAt ?? startedAt, status: finish || prev?.status === 'done' ? 'done' : 'partial', sets: countDoneSets(entries), volume: sessionVolume(entries) };
 if (finish) meta.finishedAt = finishedAt; else if (prev?.finishedAt) meta.finishedAt = prev.finishedAt;
 // Treino livre não marca o dia de academia.
 const acts = finish && !free ? { ...(rec.acts ?? {}), gym: true } : rec.acts;
 return { ...upsertWorkout({ ...rec, log }, meta), ...(acts ? { acts } : {}) };
}

/** Ao concluir: o que não foi feito fica como pulado. */
export function fecharLinhas(exIds: readonly string[], rows: Linhas, flow: Fluxo): { rows: Linhas; flow: Fluxo } {
 const next = { ...rows };
 let f = flow;
 for (const e of exIds) {
  const entries = rows[e] ?? [];
  if (!entries.some(s => s.done && s.kind !== 'warm')) f = skipExercise(f, e) as Fluxo;
  next[e] = entries.map(s => s.done || s.skip ? s : { ...s, skip: true });
 }
 return { rows: next, flow: f };
}
