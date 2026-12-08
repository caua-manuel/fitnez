import { isWarm, type SetEntry } from './workout';

export type SessionRow = SetEntry;
type Rows = Readonly<Record<string, readonly SessionRow[]>>;
type FlowMeta = { skipped?: readonly string[]; later?: readonly string[] };
export type ExerciseStatus = 'pulado' | 'feito' | 'depois' | 'em andamento' | 'pendente';

const waiting = (row: SessionRow) => !row.done && !row.skip;

export function currentSetIndex(rows: readonly SessionRow[]): number | null {
  const index = rows.findIndex(waiting);
  return index < 0 ? null : index;
}

export function exerciseStatus(rows: Rows, exId: string, meta: FlowMeta): ExerciseStatus {
  if (meta.skipped?.includes(exId)) return 'pulado';
  const work = (rows[exId] ?? []).filter(row => !isWarm(row));
  const hasDone = work.some(row => row.done);
  if (hasDone && !work.some(waiting)) return 'feito';
  if (meta.later?.includes(exId) && (work.length === 0 || work.some(waiting))) return 'depois';
  return hasDone ? 'em andamento' : 'pendente';
}

export function queue(exIds: readonly string[], meta: FlowMeta): string[] {
  const deferred = new Set(meta.later?.filter(id => exIds.includes(id)));
  return [...exIds.filter(id => !deferred.has(id)), ...deferred];
}

export function nextPending(exIds: readonly string[], rows: Rows, meta: FlowMeta, fromExId: string): string | null {
  const ids = queue(exIds, meta);
  const start = ids.indexOf(fromExId) + 1;
  return [...ids.slice(start), ...ids.slice(0, start)].find(id => {
    const status = exerciseStatus(rows, id, meta);
    return status !== 'feito' && status !== 'pulado' && (!rows[id]?.length || rows[id].some(waiting));
  }) ?? null;
}

export function skipSet(rows: readonly SessionRow[], index: number): SessionRow[] {
  return rows.map((row, i) => i === index && waiting(row) ? { ...row, skip: true } : row);
}

export function unskipSet(rows: readonly SessionRow[], index: number): SessionRow[] {
  return rows.map((row, i) => {
    if (i !== index || row.done || !row.skip) return row;
    const { skip: _skip, ...pending } = row;
    return pending;
  });
}

export function skipExercise<T extends FlowMeta>(meta: T, exId: string) {
  return { ...meta, skipped: [...new Set([...(meta.skipped ?? []), exId])], later: (meta.later ?? []).filter(id => id !== exId) };
}

export function unskipExercise<T extends FlowMeta>(meta: T, exId: string) {
  return { ...meta, skipped: (meta.skipped ?? []).filter(id => id !== exId), later: (meta.later ?? []).filter(id => id !== exId) };
}

export function moveLater<T extends FlowMeta>(meta: T, exId: string) {
  return { ...unskipExercise(meta, exId), later: [...(meta.later ?? []).filter(id => id !== exId), exId] };
}

export function pending(exIds: readonly string[], rows: Rows, meta: FlowMeta): { exId: string; reason: string }[] {
  return queue(exIds, meta).flatMap(exId => {
    const status = exerciseStatus(rows, exId, meta);
    if (status === 'feito') return [];
    const work = (rows[exId] ?? []).filter(row => !isWarm(row));
    const remaining = work.filter(waiting).length;
    const reason = remaining && work.some(row => row.done)
      ? (remaining === 1 ? 'falta 1 série' : `faltam ${remaining} séries`)
      : status === 'pulado' ? 'pulado' : status === 'depois' ? 'ficou para depois' : 'não feito';
    return [{ exId, reason }];
  });
}

export function canFinish(rows: Rows): boolean {
  return Object.values(rows).some(sets => sets.some(row => row.done && !isWarm(row)));
}

/**
 * T5.5: regra única de "exercício feito": pelo menos 1 série de trabalho concluída (aquecimento não conta). Vale na
 * confirmação de concluir ("Você fez X de Y"), na lista do treino e no Treino concluído.
 */
export function exercicioFeito(rows: readonly { done?: unknown; kind?: unknown }[] | undefined): boolean {
  return (rows ?? []).some(row => row.done === true && !isWarm(row));
}

export function progress(exIds: readonly string[], rows: Rows, _meta?: FlowMeta): { done: number; total: number } {
  return { done: exIds.filter(id => exercicioFeito(rows[id])).length, total: exIds.length };
}
