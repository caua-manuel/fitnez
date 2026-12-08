import type { DayRecord, Payload } from '../application/repository';
import { addDays, mondayOf, type DayIso } from './calendar';
import { listWorkouts } from './workoutRecord';

/** Estado de cada dia da semana atual na faixa do Início (R2 seção 1). */
export type EstadoDia = 'feito' | 'hoje' | 'planejado' | 'livre' | 'protegido' | 'perdido';
export type Ofensiva = { atual: number; maior: number; escudoDisponivel: boolean; hojeConta: boolean; semana: EstadoDia[] };

const FIXAS = ['bjj', 'volei', 'esporte'] as const;
type Fixa = typeof FIXAS[number];
const ehFixa = (k: unknown): k is Fixa => (FIXAS as readonly unknown[]).includes(k);

/** Dia cumprido: um treino concluído (em qualquer dia, até num dia livre) ou a atividade fixa da rotina marcada. */
function cumprido(rec: DayRecord | undefined, kind: unknown): boolean {
 if (!rec) return false;
 if (listWorkouts(rec).some(w => w.status === 'done')) return true;
 return ehFixa(kind) && rec.acts?.[kind] === true;
}

/**
 * Ofensiva calculada do histórico, sem nada guardado. Dia planejado = academia ou atividade fixa da rotina, a partir do
 * início do plano. Cada semana (segunda a domingo) tem 1 escudo: a 1ª falta não quebra nem soma; a 2ª zera.
 * Hoje ainda não cumprido não quebra. Descanso e dias livres não contam.
 * T5.2: um treino concluído antes da data de início também conta (concluiu hoje, a ofensiva já mostra 1); antes do
 * início, dia sem treino não quebra nem gasta escudo.
 */
export function ofensiva({ days, sched, start, today }: { days: Record<DayIso, DayRecord>; sched: readonly Payload[]; start: DayIso; today: DayIso }): Ofensiva {
 const segunda = mondayOf(today);
 const primeira = start < segunda ? mondayOf(start) : segunda;
 let atual = 0, maior = 0, escudo = true, hojeConta = false;
 let semana: EstadoDia[] = [];
 for (let s = primeira; s <= segunda; s = addDays(s, 7)) {
  escudo = true;
  semana = [];
  for (let i = 0; i < 7; i++) {
   const dia = addDays(s, i);
   const kind: unknown = sched[i]?.k;
   const valido = dia >= start;
   let estado: EstadoDia = 'livre';
   const conta = dia <= today && (valido ? cumprido(days[dia], kind) : listWorkouts(days[dia]).some(w => w.status === 'done'));
   if (conta) {
    atual += 1; maior = Math.max(maior, atual);
    if (dia === today) hojeConta = true;
    estado = 'feito';
   } else if (valido && (kind === 'gym' || ehFixa(kind))) {
    if (dia === today) estado = 'hoje';
    else if (dia > today) estado = 'planejado';
    else if (escudo) { escudo = false; estado = 'protegido'; }
    else { atual = 0; estado = 'perdido'; }
   }
   semana.push(estado);
  }
 }
 return { atual, maior, escudoDisponivel: escudo, hojeConta, semana };
}
