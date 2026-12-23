import type { DayRecord, Payload } from '../application/repository';
import { addDays, mondayOf, type DayIso } from './calendar';
import { META_SEMANA, atividadesDoDia } from './semanaAtividades';
import { planWorkoutsDone, weekMet, weeklyGoal } from './weekStreak';

// Estágios do Frango. Desde a issue #33 (ADR 024) ele cresce com as semanas em que a pessoa chegou à meta de atividades. Calculado
// do histórico, sem nada guardado, e nunca diminui: as semanas de antes da troca valem pela regra antiga ou pela nova.

export type PoseEstagio = 'estagio-1' | 'estagio-2' | 'estagio-3' | 'estagio-4';
export interface Estagio { pose: PoseEstagio; nome: string; /** semanas alcançadas para chegar nele */ desde: number }

/** Também é o que pede o último estágio. */
export const SEMANAS_DO_PLANO = 12;
export const ESTAGIOS: readonly Estagio[] = [
 { pose: 'estagio-1', nome: 'Frango', desde: 0 },
 { pose: 'estagio-2', nome: 'Frango focado', desde: 2 },
 { pose: 'estagio-3', nome: 'Frango forte', desde: 6 },
 { pose: 'estagio-4', nome: 'Galo Monstro', desde: 12 },
];

/** Primeira semana que vale só pela regra nova (segunda-feira). */
export const TROCA_DE_REGRA: DayIso = '2026-12-28';

interface Historico { days: Record<string, DayRecord>; sched: readonly Payload[]; start: DayIso; today: DayIso; /** Meta de cada semana (segunda-feira); sem informar, 5. */ meta?: (segunda: DayIso) => number }

/** Regra antiga: segundas das semanas do plano com os treinos feitos (meta − 1; 1 na semana leve). No máximo 12, só antes da troca. */
function semanasDoPlano({ days, sched, start, today }: Historico): DayIso[] {
 const first = mondayOf(start), goal = weeklyGoal(sched), out: DayIso[] = [];
 for (let w = 0, seg = first; seg <= today && seg < TROCA_DE_REGRA && out.length < SEMANAS_DO_PLANO; w++, seg = addDays(first, w * 7)) {
  let done = 0;
  for (let i = 0; i < 7; i++) { const d = addDays(seg, i); if (d >= start && d <= today) done += planWorkoutsDone(days[d]); }
  if (goal > 0 && weekMet(done, goal, w)) out.push(seg);
 }
 return out;
}

/** Segundas das semanas alcançadas, em ordem. A semana em andamento só entra quando a meta já foi batida. */
export function semanasAlcancadas(h: Historico): DayIso[] {
 const porSemana = new Map<DayIso, number>();
 for (const d of Object.keys(h.days)) if (d <= h.today && atividadesDoDia(h.days[d]).length) { const seg = mondayOf(d); porSemana.set(seg, (porSemana.get(seg) ?? 0) + 1); }
 return [...new Set([...semanasDoPlano(h), ...[...porSemana].filter(([seg, n]) => n >= (h.meta?.(seg) ?? META_SEMANA)).map(([seg]) => seg)])].sort();
}

/** Quantas das últimas 12 semanas (contando a atual) foram alcançadas: o resultado de 90 dias da V2. */
export function nasUltimas12(alcancadas: readonly DayIso[], today: DayIso): number {
 const desde = addDays(mondayOf(today), -11 * 7);
 return alcancadas.filter(s => s >= desde).length;
}

/** 0 a 1 semana: Frango; 2 a 5: Frango focado; 6 a 11: Frango forte; 12: Galo Monstro. */
export function estagioDe(semanas: number): Estagio {
 let e = ESTAGIOS[0]!;
 for (const x of ESTAGIOS) if (semanas >= x.desde) e = x;
 return e;
}

/** O próximo estágio e quantas semanas cumpridas faltam para ele ("Frango forte em 3 semanas"); null no Galo Monstro. */
export function proximoEstagio(semanas: number): { estagio: Estagio; faltam: number } | null {
 const e = ESTAGIOS.find(x => x.desde > semanas);
 return e ? { estagio: e, faltam: e.desde - semanas } : null;
}

export const semanasTexto = (n: number): string => `${n} ${n === 1 ? 'semana alcançada' : 'semanas alcançadas'}`;
/** "Frango focado · 3 semanas alcançadas". */
export const linhaDoEstagio = (semanas: number): string => `${estagioDe(semanas).nome} · ${semanasTexto(semanas)}`;

/** "Frango forte em 3 semanas" / "em 1 semana"; no Galo Monstro, "Último estágio". */
export function textoDoProximo(semanas: number): string {
 const p = proximoEstagio(semanas);
 return p ? `${p.estagio.nome} em ${p.faltam} ${p.faltam === 1 ? 'semana' : 'semanas'}` : 'Último estágio';
}
