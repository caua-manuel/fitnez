import type { DayRecord, Payload } from '../application/repository';
import { addDays, type DayIso } from './calendar';
import { fazAcademia, type ConfigSemana } from './metaSemana';
import { opcoesDeEsporte, type EsporteKey } from './marcarAtividade';
import { atividadesDoDia } from './semanaAtividades';
import { listWorkouts } from './workoutRecord';

// Resposta ao "E hoje?" (issue #25, ADR 026). Dois campos opcionais no registro do dia: `resp` (hoje) e `amanha` (a escolha
// para o dia seguinte, guardada no dia em que foi feita). Nada aqui conta como treino e nada cobra o que não foi feito.

export type Resposta = 'nao' | 'vou';
export type Amanha = 'academia' | EsporteKey | 'nao';
export const RESPOSTAS: readonly Resposta[] = ['nao', 'vou'];
export const AMANHA: readonly Amanha[] = ['academia', 'bjj', 'volei', 'esporte', 'nao'];

export const responder = (rec: DayRecord | undefined, resp: Resposta): DayRecord => ({ ...rec, resp });

/** Escolhe o de amanhã; escolher o mesmo de novo desfaz. */
export function combinar(rec: DayRecord | undefined, escolha: Amanha): DayRecord {
 const { amanha, ...resto } = rec ?? {};
 return amanha === escolha ? resto : { ...resto, amanha: escolha };
}

/** O que foi combinado na véspera para `day`. */
export const combinadoPara = (days: Record<DayIso, DayRecord>, day: DayIso): Amanha | null => days[addDays(day, -1)]?.amanha ?? null;

/** "Hoje não", respondido hoje ou combinado ontem. O que foi feito ou aberto no dia vale mais do que a resposta. */
export function diaFechado(days: Record<DayIso, DayRecord>, today: DayIso): boolean {
 const rec = days[today];
 if (atividadesDoDia(rec).length || listWorkouts(rec).length) return false;
 return (rec?.resp ?? (combinadoPara(days, today) === 'nao' ? 'nao' : 'vou')) === 'nao';
}

export const opcoesDeAmanha = (sched: readonly Payload[], semana?: ConfigSemana): { key: Amanha; nome: string }[] =>
 [...(fazAcademia({ sched, semana }) ? [{ key: 'academia' as const, nome: 'Academia' }] : []), ...opcoesDeEsporte(sched, semana), { key: 'nao', nome: 'Não' }];
