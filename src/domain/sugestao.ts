import type { DayRecord, Payload, Plan, StateV3 } from '../application/repository';
import { addDays, mondayOf, type DayIso } from './calendar';
import { atividadeCurta } from './dayActivity';
import { metaDaSemana } from './metaSemana';
import { isLower, muscleGroupOf } from './muscleGroups';
import { inicioQueConta } from './planStart';
import { combinadoPara, diaFechado } from './respostaDoDia';
import { semanaDeAtividades } from './semanaAtividades';
import { planWorkoutsDone } from './weekStreak';
import { isDone, listWorkouts } from './workoutRecord';

// "E hoje?" (issue #24): qual treino do plano faz mais sentido hoje. Só escolhe entre os treinos que já existem; séries,
// repetições e cargas continuam iguais. A regra de pernas é a do ADR 012, a mesma de semanaDentroDasRegras (divisoes.ts).

export interface Adiado { id: string; por: 'ontem' | 'amanha' }
export type Sugestao =
 | { tipo: 'treino'; id: string; /** Dias desde a última vez; null: nunca feito. */ dias: number | null; /** Treino parado há mais tempo que a regra de pernas deixou para outro dia. */ adiado: Adiado | null }
 | { tipo: 'pernas'; adiado: Adiado } | { tipo: 'descanso' } | { tipo: 'sem-treinos' };

const DIA = 86400000;
const utc = (d: DayIso) => Date.parse(`${d}T00:00:00Z`);
const diaDaSemana = (d: DayIso) => (new Date(utc(d)).getUTCDay() + 6) % 7;

/** `eh`: a maior parte dos exercícios é de pernas. `tem`: também o corpo inteiro (algum de quadríceps ou posterior). */
function pernas(plan: Plan, id: string): { eh: boolean; tem: boolean } {
 let baixo = 0, cima = 0, tem = false;
 for (const e of plan.sess[id]?.ex ?? []) {
  const g = plan.ex[e] ? muscleGroupOf(e, plan.ex[e]!) : null;
  if (g === null || g === 'core') continue;
  if (isLower(g)) baixo++; else cima++;
  if (g === 'quadriceps' || g === 'posterior-gluteos') tem = true;
 }
 return { eh: baixo > cima, tem };
}

function ultimaVez(days: Record<DayIso, DayRecord>, id: string, antes: DayIso): DayIso | null {
 return Object.keys(days).filter(d => d < antes && isDone(days[d], id)).sort().at(-1) ?? null;
}

export function sugerirTreino({ plan, sched, days, today, inicio, amanha, meta, combinado = false }: {
 plan: Plan; sched: readonly Payload[]; days: Record<DayIso, DayRecord>; today: DayIso;
 /** Primeiro dia que conta do plano (inicioQueConta): antes dele nada ficou para trás. */ inicio: DayIso;
 /** Há atividade amanhã? Sem informar, vale a rotina. */ amanha?: boolean;
 /** Meta da semana; sem informar, 5. */ meta?: number;
 /** Academia combinada na véspera: vale mesmo em dia livre ou com a semana completa. */ combinado?: boolean;
}): Sugestao {
 const daRotina = (i: number): string | null => { const d = sched[i]; return d?.k === 'gym' && typeof d.s === 'string' && plan.sess[d.s] ? d.s : null; };
 const previstos = Array.from({ length: 7 }, (_, i) => daRotina(i));
 const naRotina = new Set(previstos.filter(Boolean));
 const existentes = plan.order.filter(id => plan.sess[id]?.ex.some(e => plan.ex[e]));
 const candidatos = naRotina.size ? [...new Set([...existentes, ...naRotina])].filter((id): id is string => naRotina.has(id) && Boolean(plan.sess[id!]?.ex.length)) : existentes;
 if (!candidatos.length) return { tipo: 'sem-treinos' };

 const segunda = mondayOf(today), hoje = diaDaSemana(today);
 const feitos = Array.from({ length: hoje + 1 }, (_, i) => planWorkoutsDone(days[addDays(segunda, i)])).reduce((a, b) => a + b, 0);
 const naSemana = previstos.filter(Boolean).length || candidatos.length;
 const ateHoje = naRotina.size ? previstos.filter((id, i) => id && i <= hoje && addDays(segunda, i) >= inicio).length : naSemana;
 // Dia de academia: até completar os treinos do plano na semana. Dia livre: só se algum ficou para trás.
 if (!combinado && (semanaDeAtividades({ days, today, meta }).completa || feitos >= (previstos[hoje] ? naSemana : ateHoje))) return { tipo: 'descanso' };

 const pernasOntem = listWorkouts(days[addDays(today, -1)]).some(w => w.status === 'done' && pernas(plan, w.sessionId).tem);
 const atividadeAmanha = amanha ?? atividadeCurta(sched[(hoje + 1) % 7]) !== null;
 const fila = candidatos.map((id, ordem) => { const u = ultimaVez(days, id, today); return { id, ordem, dias: u ? Math.round((utc(today) - utc(u)) / DIA) : null }; })
  // Nunca feito vem antes; em empate, o previsto para hoje e depois a ordem do plano.
  .sort((a, b) => (b.dias ?? Infinity) === (a.dias ?? Infinity) ? Number(b.id === previstos[hoje]) - Number(a.id === previstos[hoje]) || a.ordem - b.ordem : (b.dias ?? Infinity) - (a.dias ?? Infinity));
 let adiado: Adiado | null = null;
 for (const { id, dias } of fila) {
  const p = pernas(plan, id);
  const por = p.tem && pernasOntem ? 'ontem' : p.eh && atividadeAmanha ? 'amanha' : null;
  if (!por) return { tipo: 'treino', id, dias, adiado };
  adiado ??= { id, por };
 }
 return { tipo: 'pernas', adiado: adiado! };
}

export function sugestaoDeHoje(state: StateV3, today: DayIso): Sugestao {
 const { days } = state.history, escolha = days[today]?.amanha;
 return sugerirTreino({ plan: state.catalog.plan, sched: state.settings.sched, days, today, inicio: inicioQueConta(state.settings, today), meta: metaDaSemana(state.settings, today),
  amanha: escolha === undefined ? undefined : escolha !== 'nao' && escolha !== 'academia', combinado: combinadoPara(days, today) === 'academia' });
}

/** O dia de hoje é de esporte? O combinado na véspera vale mais do que a rotina. */
export function esporteDeHoje(state: StateV3, today: DayIso): 'bjj' | 'volei' | 'esporte' | null {
 const c = combinadoPara(state.history.days, today);
 if (c) return c === 'academia' || c === 'nao' ? null : c;
 const k = state.settings.sched[diaDaSemana(today)]?.k;
 return k === 'bjj' || k === 'volei' || k === 'esporte' ? k : null;
}

/** O treino de hoje para qualquer tela: o aberto, o já feito ou o sugerido. Dia de esporte da rotina ou descanso: null. */
export function treinoDeHoje(state: StateV3, today: DayIso): string | null {
 const { plan } = state.catalog, rec = state.history.days[today];
 const doDia = listWorkouts(rec).filter(w => plan.sess[w.sessionId]);
 const id = (doDia.find(w => w.status === 'partial') ?? doDia.find(w => w.status === 'done'))?.sessionId ?? (rec?.over && plan.sess[rec.over] ? rec.over : null);
 if (id) return id;
 if (diaFechado(state.history.days, today) || esporteDeHoje(state, today)) return null;
 const s = sugestaoDeHoje(state, today);
 return s.tipo === 'treino' ? s.id : null;
}

export const motivoDaSugestao = (dias: number | null): string => dias === null ? 'Ainda não feito neste plano.' : dias === 1 ? 'Último: ontem.' : `Parado há ${dias} dias.`;
export const adiadoTexto = (plan: Plan, a: Adiado): string => `${plan.sess[a.id]?.name ?? 'O treino'} fica para outro dia: ${a.por === 'ontem' ? 'ontem teve pernas' : 'amanhã tem atividade'}.`;
