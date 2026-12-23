import type { Exercise } from '../application/repository';
import { incrementoDeCarga, repRange, type Suggestion } from './progression';
import { confirmSet, placeholderFor } from './setPlaceholder';
import { isWarm, parseNumber, setsForWeek, type SetEntry } from './workout';

// Registro com 1 toque por exercício (issue #27, ADR 025). O ✓ quer dizer "fiz como sugerido": cada série recebe o mesmo valor
// que o ✓ da série já gravaria. Aquecimento não entra.

export interface Contexto { ex: Exercise; week: number; suggestion: Suggestion; previous: readonly SetEntry[] }
export type Concluido = { ok: true; rows: SetEntry[] } | { ok: false; falta: 'kg' | 'reps' };

/** Conclui todas as séries de trabalho pendentes. Sem valor para sugerir, não grava nada: quem chama abre o ajuste. */
export function concluirExercicio(rows: readonly SetEntry[], ctx: Contexto): Concluido {
 const next = rows.map(r => ({ ...r }));
 let index = 0;
 for (let i = 0; i < next.length; i++) {
  if (isWarm(next[i]!)) continue;
  const at = index++;
  if (next[i]!.done) continue;
  const r = confirmSet({ kg: next[i]!.kg, reps: next[i]!.reps }, placeholderFor({ ...ctx, today: next, index: at }), ctx.ex);
  if (!r.ok) return { ok: false, falta: r.falta };
  next[i] = r.set;
 }
 return { ok: true, rows: next };
}

/** Desfaz o exercício inteiro: as séries voltam a ficar em branco. */
export const desfazerExercicio = (rows: readonly SetEntry[]): SetEntry[] => rows.map(r => isWarm(r) ? { ...r } : { kg: '', reps: '', done: false });

/** Grava a mesma carga e as mesmas repetições em todas as séries de trabalho. */
export const ajustarExercicio = (rows: readonly SetEntry[], kg: string, reps: string): SetEntry[] => rows.map(r => isWarm(r) ? { ...r } : { kg, reps, done: true });

/** "3 × 8" ou, com séries diferentes, "8, 8 e 7"; sem valor, a faixa do plano. `kg`: a da primeira série. */
export function resumoDoExercicio(rows: readonly SetEntry[], ctx: Contexto): { kg: string | null; reps: string; feito: boolean } {
 const trabalho = rows.filter(r => !isWarm(r)), feito = trabalho.length > 0 && trabalho.every(r => r.done);
 const c = concluirExercicio(rows, ctx);
 const vistas = (c.ok ? c.rows : trabalho).filter(r => !isWarm(r));
 const reps = vistas.map(r => r.reps);
 if (!c.ok || reps.some(r => !r)) return { kg: placeholderFor({ ...ctx, today: rows, index: 0 }).kg, reps: `${trabalho.length} × ${placeholderFor({ ...ctx, today: rows, index: 0 }).dica.reps}`, feito };
 const texto = new Set(reps).size === 1 ? `${reps.length} × ${reps[0]}` : `${reps.slice(0, -1).join(', ')} e ${reps.at(-1)}`;
 return { kg: vistas[0]?.kg || null, reps: texto, feito };
}

/** "Fiz mais" (issue #28): +1 repetição em cada série feita, até o topo da faixa da semana. Nada a somar: null. */
export function fizMais(rows: readonly SetEntry[], ex: Exercise, week: number): SetEntry[] | null {
 const topo = repRange(setsForWeek(ex, week).reps)?.max;
 const pode = (r: SetEntry) => { const n = parseNumber(r.reps); return !isWarm(r) && r.done && n !== null && topo !== undefined && n < topo; };
 if (ex.m === 's' || ex.m === 'kgs' || !rows.some(pode)) return null;
 return rows.map(r => pode(r) ? { ...r, reps: String(parseNumber(r.reps)! + 1) } : { ...r });
}

/** " · 20 kg" na lista. No peso do corpo sem carga extra não há o que mostrar ("0 kg" parecia erro). */
export const cargaTexto = (kg: string | null, ex: Exercise): string => !kg || ex.m === 's' || (ex.m !== 'kg' && !parseNumber(kg)) ? '' : ` · ${kg} kg`;

/** Passo dos botões − e +: o mesmo aumento que a progressão já usa (2,5 kg; 5 kg em pernas). */
export function passoDaCarga(kg: string, sentido: 1 | -1, pernas: boolean): string {
 const n = Math.max(0, (parseNumber(kg) ?? 0) + sentido * incrementoDeCarga(pernas));
 return String(Math.round(n * 100) / 100).replace('.', ',');
}
export function passoDasRepeticoes(reps: string, sentido: 1 | -1, faixa = ''): string {
 const n = parseNumber(reps);
 return String(n === null ? repRange(faixa)?.min ?? 1 : Math.max(1, Math.round(n) + sentido));
}
