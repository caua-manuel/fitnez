import type { DayRecord } from '../application/repository';
import { addDays, type DayIso } from './calendar';
import { atividadesDoDia } from './semanaAtividades';
import { listWorkouts } from './workoutRecord';

// Dias de abertura (issue #26, ADR 026): responde "abri sem lembrar?". Fica só no aparelho, no máximo um registro por dia.

export type Via = 'icone' | 'aviso';
export type Aberturas = Record<DayIso, Via>;
export const VIAS: readonly Via[] = ['icone', 'aviso'];
/** Dias guardados: pouco mais de um ano. */
export const ABERTURAS_MAX = 400;

/** Acrescenta o dia. A primeira abertura vale: abrir de novo no mesmo dia devolve o mesmo objeto (nada a gravar). */
export function registrarAbertura(antes: Aberturas | undefined, day: DayIso, via: Via): Aberturas {
 if (antes?.[day]) return antes;
 const dias = [...Object.keys(antes ?? {}), day].sort().slice(-ABERTURAS_MAX);
 return Object.fromEntries(dias.map(d => [d, antes?.[d] ?? via]));
}

/** Junta duas listas; no mesmo dia vale a segunda. Sem nenhuma, undefined. */
export function juntarAberturas(a: Aberturas | undefined, b: Aberturas | undefined): Aberturas | undefined {
 if (!a && !b) return undefined;
 const todas = { ...a, ...b };
 return Object.fromEntries(Object.keys(todas).sort().slice(-ABERTURAS_MAX).map(d => [d, todas[d]!]));
}

/** O dia teve resposta ao "E hoje?": "hoje não", dia reaberto, atividade marcada ou treino aberto. */
export const diaRespondido = (rec: DayRecord | undefined): boolean => rec?.resp !== undefined || atividadesDoDia(rec).length > 0 || listWorkouts(rec).length > 0;

export interface ResumoAberturas { abertos: number; porAviso: number; /** Abertos por conta própria e com resposta: o critério do teste de 7 dias. */ sozinho: number }
export function resumoAberturas({ aberturas, days, today, janela }: { aberturas: Aberturas | undefined; days: Record<DayIso, DayRecord>; today: DayIso; janela: number }): ResumoAberturas {
 const dias = Array.from({ length: janela }, (_, i) => addDays(today, -i)).filter(d => aberturas?.[d]);
 return { abertos: dias.length, porAviso: dias.filter(d => aberturas![d] === 'aviso').length, sozinho: dias.filter(d => aberturas![d] === 'icone' && diaRespondido(days[d])).length };
}
