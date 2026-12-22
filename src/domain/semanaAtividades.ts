import type { DayRecord } from '../application/repository';
import { addDays, mondayOf, type DayIso } from './calendar';
import { listWorkouts } from './workoutRecord';

// Sua semana (ADR 024, issue #22): conta os dias com alguma atividade, de segunda a domingo. Substitui a ofensiva.
// Nada é guardado e nada zera: faltar não muda número nenhum.

export type Atividade = 'academia' | 'jiu' | 'volei' | 'esporte';
export interface DiaAtivo { day: DayIso; atividades: Atividade[] }
export interface SemanaAtividades { /** Dias com atividade, em ordem. */ dias: DiaAtivo[]; feitos: number; meta: number; completa: boolean }

/** Atividades por semana (decisão do dono, 22/12/2026): qualquer mistura, no máximo 1 por dia. */
export const META_SEMANA = 5;

/** O que foi feito no dia, sem repetir. Treino livre conta; treino só aberto não. A agenda da rotina não importa. */
export function atividadesDoDia(rec: DayRecord | null | undefined): Atividade[] {
 const out: Atividade[] = [];
 if (rec?.done === true || listWorkouts(rec).some(w => w.status === 'done')) out.push('academia');
 if (rec?.acts?.bjj === true) out.push('jiu');
 if (rec?.acts?.volei === true) out.push('volei');
 if (rec?.acts?.esporte === true) out.push('esporte');
 return out;
}

export function semanaDeAtividades({ days, today, meta = META_SEMANA }: { days: Record<DayIso, DayRecord>; today: DayIso; meta?: number }): SemanaAtividades {
 const segunda = mondayOf(today);
 const dias = Array.from({ length: 7 }, (_, i) => addDays(segunda, i)).filter(d => d <= today)
  .map(day => ({ day, atividades: atividadesDoDia(days[day]) })).filter(d => d.atividades.length > 0);
 return { dias, feitos: dias.length, meta, completa: dias.length >= meta };
}

/** "3 de 5". Passar da meta não vira recorde: continua "5 de 5". */
export const resumoDaSemana = (s: Pick<SemanaAtividades, 'feitos' | 'meta'>): string => `${Math.min(s.feitos, s.meta)} de ${s.meta}`;
