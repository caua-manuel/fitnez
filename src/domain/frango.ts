import type { DayRecord, Payload } from '../application/repository';
import { addDays, mondayOf, type DayIso } from './calendar';
import { planWorkoutsDone, weekMet, weeklyGoal } from './weekStreak';

// Estágios do Frango (R4, docs/redesenho/R4-evolucao-perfil.md; T5 do redesenho v2). Calculado do histórico, sem nada
// guardado: cada semana do plano em que a meta da semana foi cumprida (`weekMet`, a mesma regra da sequência) conta.

export type PoseEstagio = 'estagio-1' | 'estagio-2' | 'estagio-3' | 'estagio-4';
export interface Estagio { pose: PoseEstagio; nome: string; /** semanas cumpridas para chegar nele */ desde: number }

export const SEMANAS_DO_PLANO = 12;
export const ESTAGIOS: readonly Estagio[] = [
 { pose: 'estagio-1', nome: 'Frango', desde: 0 },
 { pose: 'estagio-2', nome: 'Frango focado', desde: 2 },
 { pose: 'estagio-3', nome: 'Frango forte', desde: 6 },
 { pose: 'estagio-4', nome: 'Galo Monstro', desde: 12 },
];

const DAY = 86400000;
const utc = (d: DayIso) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y!, m! - 1, dd!); };

/**
 * Semanas do plano (de segunda a domingo, desde a semana do início) com a meta cumprida, até hoje. A semana em
 * andamento só conta quando a meta já foi batida. No máximo 12.
 */
export function semanasCumpridas(input: { days: Record<string, DayRecord>; sched: readonly Payload[]; start: DayIso; today: DayIso }): number {
 const first = mondayOf(input.start);
 if (input.today < first) return 0;
 const current = Math.floor((utc(input.today) - utc(first)) / DAY / 7);
 const goal = weeklyGoal(input.sched);
 let n = 0;
 for (let w = 0; w <= current && n < SEMANAS_DO_PLANO; w++) {
  let done = 0;
  for (let i = 0; i < 7; i++) { const d = addDays(first, w * 7 + i); if (d >= input.start && d <= input.today) done += planWorkoutsDone(input.days[d]); }
  if (goal > 0 && weekMet(done, goal, w)) n++;
 }
 return n;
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

/**
 * Semana mostrada ao usuário (T5.1 d): a semana em que a pessoa está, contada a partir de 1. Com 0 semanas cumpridas é a
 * "Semana 1 de 12"; com 3 cumpridas, a 4. Nunca passa de 12. As regras (estágios, semanas cumpridas) não mudam.
 */
export const semanaMostrada = (semanas: number): number => Math.min(SEMANAS_DO_PLANO, Math.max(0, semanas) + 1);

/** "Frango focado · semana 4 de 12" (3 semanas cumpridas). */
export const linhaDoEstagio = (semanas: number): string => `${estagioDe(semanas).nome} · semana ${semanaMostrada(semanas)} de ${SEMANAS_DO_PLANO}`;

/** "Frango forte em 3 semanas" / "em 1 semana"; no Galo Monstro, "Plano completo". */
export function textoDoProximo(semanas: number): string {
 const p = proximoEstagio(semanas);
 return p ? `${p.estagio.nome} em ${p.faltam} ${p.faltam === 1 ? 'semana' : 'semanas'}` : 'Plano completo';
}
