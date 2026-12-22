import type { DayRecord, Payload } from '../application/repository';
import { listWorkouts } from './workoutRecord';

// Meta da semana do plano (conteudo-aval-ondas-hevy.md, seção 6). Treino livre (sessionId 'livre') e aulas não contam.

export const FREE_SESSION_ID = 'livre';

/** Treinos do plano concluídos no dia (legado `done: true` sem registro de treino vale 1). */
export function planWorkoutsDone(day: DayRecord | null | undefined): number {
 const n = listWorkouts(day).filter(w => w.status === 'done' && w.sessionId !== FREE_SESSION_ID).length;
 return n === 0 && day?.done === true ? 1 : n;
}

export const weeklyGoal = (sched: readonly Payload[]): number => sched.filter(d => d?.k === 'gym').length;
export function weekMet(done: number, goal: number, week: number): boolean {
 const deload = week < 12 && week % 4 === 3;
 return done >= (deload ? 1 : Math.max(1, goal - 1));
}
