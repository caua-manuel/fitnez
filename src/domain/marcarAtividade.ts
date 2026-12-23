import type { DayRecord, Payload } from '../application/repository';
import { nomeDoEsporte, type ConfigSemana } from './metaSemana';
import { FREE_SESSION_ID } from './weekStreak';
import { getWorkout, upsertWorkout } from './workoutRecord';

// "Fiz outra coisa" (issue #23): marcar esporte ou treino em qualquer dia, com os campos que já existem (`acts`, `workouts`).
// Funções puras: devolvem o registro novo do dia. Treino marcado aqui não inventa séries nem cargas.

export type EsporteKey = 'bjj' | 'volei' | 'esporte';
const NOTA_AULA = 'aula-bjj';

/** Os esportes da pessoa: os escolhidos (issue #34) e os da rotina. Sem escolha, jiu-jitsu e vôlei, mais o da rotina. */
export function opcoesDeEsporte(sched: readonly Payload[], semana?: ConfigSemana): { key: EsporteKey; nome: string }[] {
 const naRotina = (k: EsporteKey) => sched.some(d => d?.k === k);
 const tem = (k: EsporteKey) => naRotina(k) || (semana ? semana.atividades.includes(k) : k !== 'esporte');
 return ([['bjj', 'Jiu-jitsu'], ['volei', 'Vôlei'], ['esporte', nomeDoEsporte({ sched, semana })]] as const).filter(([k]) => tem(k)).map(([key, nome]) => ({ key, nome }));
}

export function marcarEsporte(rec: DayRecord | undefined, key: EsporteKey, on: boolean): DayRecord {
 const next: DayRecord = { ...rec, acts: { ...rec?.acts, [key]: on } };
 if (key !== 'bjj' || on) return next;
 // A sensação e a observação são da aula: saem junto com ela.
 delete next.feel;
 if (next.notes) {
  const { [NOTA_AULA]: _aula, ...resto } = next.notes;
  if (Object.keys(resto).length) next.notes = resto; else delete next.notes;
 }
 return next;
}

/** Conclui o treino no dia sem abrir a execução. Se havia um aberto, vale o que já estava registrado. */
export function marcarTreinoFeito(rec: DayRecord | undefined, sessionId: string, agora: number): DayRecord {
 const antes = getWorkout(rec, sessionId);
 const next = upsertWorkout(rec, { ...antes, sessionId, startedAt: antes?.startedAt ?? agora, finishedAt: agora, status: 'done', sets: antes?.sets ?? 0, volume: antes?.volume ?? 0 });
 return sessionId === FREE_SESSION_ID ? next : { ...next, acts: { ...rec?.acts, gym: true } };
}

/** "Academia" para quem não tem treinos no plano: um treino livre feito, sem séries (issue #34). Desmarcar só tira esse. */
export const academiaMarcada = (rec: DayRecord | undefined): boolean => { const w = getWorkout(rec, FREE_SESSION_ID); return w?.status === 'done' && w.sets === 0; };
export function desmarcarAcademia(rec: DayRecord | undefined): DayRecord {
 const { workout, workouts, ...resto } = rec ?? {};
 const outros = Object.fromEntries(Object.entries(workouts ?? {}).filter(([id]) => id !== FREE_SESSION_ID)), ficou = Object.values(outros);
 return ficou.length ? { ...resto, workouts: outros, workout: workout && workout.sessionId !== FREE_SESSION_ID ? workout : ficou[ficou.length - 1] } : resto;
}

const CAMPOS = ['acts', 'feel', 'notes', 'workout', 'workouts'] as const;
/** Desfazer: devolve só os campos que a marcação muda, sem perder o que foi registrado depois (água, refeição). `undefined`: o dia volta a não existir. */
export function restaurarMarcacao(atual: DayRecord | undefined, antes: DayRecord | undefined): DayRecord | undefined {
 const next: Record<string, unknown> = { ...atual };
 for (const c of CAMPOS) if (antes?.[c] === undefined) delete next[c]; else next[c] = antes[c];
 return !antes && Object.keys(next).length === 0 ? undefined : next as DayRecord;
}
