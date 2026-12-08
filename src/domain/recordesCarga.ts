import type { DayRecord, Plan } from '../application/repository';
import type { DayIso } from './calendar';
import { eligibleLift } from './records';
import { workingSets } from './setPlaceholder';

// Recordes de carga (R4, html/r4/03; T5 do redesenho v2). A mesma regra de `records.ts`: só exercícios em kg, séries
// de trabalho concluídas. Um recorde é a maior carga do exercício que passou a maior carga de antes (a primeira vez
// que se faz um exercício não é recorde, como no aviso de recorde do treino).

export interface RecordeDeCarga { exId: string; nome: string; dia: DayIso; kg: number; reps: number; /** quanto passou do recorde anterior */ ganho: number }

const utc = (d: DayIso) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y!, m! - 1, dd!); };

/** O recorde atual de cada exercício, do mais recente ao mais antigo. */
export function recordesDeCarga(days: Record<string, DayRecord>, plan: Pick<Plan, 'ex'>, today: DayIso): RecordeDeCarga[] {
 const out: RecordeDeCarga[] = [];
 for (const [exId, ex] of Object.entries(plan.ex ?? {})) {
  if (ex?.m !== 'kg') continue;
  let melhor: { kg: number; reps: number } | null = null, recorde: RecordeDeCarga | null = null;
  for (const dia of Object.keys(days).sort()) {
   if (dia > today) break;
   let doDia: { kg: number; reps: number } | null = null;
   for (const s of workingSets(days[dia]?.log?.[exId])) {
    const l = eligibleLift(ex, s);
    if (l && (!doDia || l.kg > doDia.kg || (l.kg === doDia.kg && l.reps > doDia.reps))) doDia = l;
   }
   if (!doDia) continue;
   if (melhor && doDia.kg > melhor.kg) recorde = { exId, nome: ex.n, dia, kg: doDia.kg, reps: doDia.reps, ganho: Math.round((doDia.kg - melhor.kg) * 100) / 100 };
   if (!melhor || doDia.kg > melhor.kg) melhor = doDia;
  }
  if (recorde) out.push(recorde);
 }
 return out.sort((a, b) => (a.dia === b.dia ? b.kg - a.kg : a.dia < b.dia ? 1 : -1));
}

/** Recorde deste mês (do calendário de hoje). */
export const ehDoMes = (r: RecordeDeCarga, today: DayIso) => r.dia.slice(0, 7) === today.slice(0, 7);

/** "hoje", "ontem", "há 5 dias", "há 3 semanas", "há 1 mês", "há 4 meses". */
export function quando(dia: DayIso, today: DayIso): string {
 const n = Math.round((utc(today) - utc(dia)) / 86400000);
 if (n <= 0) return 'hoje';
 if (n === 1) return 'ontem';
 if (n < 14) return `há ${n} dias`;
 if (n < 30) return `há ${Math.floor(n / 7)} semanas`;
 const m = Math.floor(n / 30);
 return m === 1 ? 'há 1 mês' : `há ${m} meses`;
}
