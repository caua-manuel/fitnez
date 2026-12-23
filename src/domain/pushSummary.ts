import type { DayRecord, ReminderTimes, StateV3 } from '../application/repository';
import { addDays, mondayOf, type DayIso } from './calendar';
import { sportLabelOf } from './dayActivity';
import { opcoesDoDia } from './dietaV2';
import { visibleMeals, type DietDay, type DietOption, type MealKey } from './diet';
import { nomeParaEscolher, proximaRefeicao } from './proximaRefeicao';
import { combinadoPara, diaFechado } from './respostaDoDia';
import { atividadesDoDia, semanaDeAtividades } from './semanaAtividades';
import { esporteDeHoje, sugestaoDeHoje } from './sugestao';

// Textos dos lembretes (issue #32, ADR 027). São montados aqui, no aparelho, para os próximos dias; o service worker só escolhe
// o do dia. O servidor nunca vê estes textos. Sem cobrança: nada de "faltam" ou "você ainda não".

/** Uma semana sem abrir pausa os avisos no servidor; duas de folga cobrem fuso e atraso. */
export const DIAS_DE_TEXTO = 14;
/** A partir desta hora o lembrete de treino fala de amanhã. */
export const NOITE = '18:00';
export const TEXTO_MAX = 180;
export interface ResumoPush { v: 2; treino: Record<DayIso, string>; dieta: Record<DayIso, { body: string; meal?: MealKey }>; semana: Record<DayIso, string> }

const NOME_REFEICAO: Record<MealKey, string> = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche', pos: 'Pós-treino', jantar: 'Jantar' };
const ultima = (l: readonly string[], e: string) => l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} ${e} ${l[l.length - 1]}`;
const cortar = (t: string) => t.length > TEXTO_MAX ? `${t.slice(0, TEXTO_MAX - 1)}…` : t;
const minusculo = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

function nomeDoEsporte(state: StateV3, k: 'bjj' | 'volei' | 'esporte'): string {
 return k === 'bjj' ? 'jiu-jitsu' : k === 'volei' ? 'vôlei' : minusculo(sportLabelOf(state.settings.sched.find(d => d?.k === 'esporte')));
}

export function textoDoTreino(state: StateV3, day: DayIso, hora: string): string {
 const noite = hora >= NOITE, alvo = noite ? addDays(day, 1) : day, quando = noite ? 'Amanhã' : 'Hoje';
 if (combinadoPara(state.history.days, alvo) === 'nao') return `${quando} ficou livre, como você combinou.`;
 const esporte = esporteDeHoje(state, alvo);
 if (esporte) return `${quando} tem ${nomeDoEsporte(state, esporte)}.${noite ? ' Combinado?' : ' Bom treino.'}`;
 const s = sugestaoDeHoje(state, alvo);
 if (s.tipo !== 'treino') return `${quando} é dia livre no seu plano.`;
 const nome = state.catalog.plan.sess[s.id]?.name ?? 'Treino', parado = s.dias !== null && s.dias > 1 ? `está parado há ${s.dias} dias` : 'é o próximo do seu plano';
 return noite ? `Amanhã: ${nome}, que ${parado}. Combinado?` : `${nome} ${parado}. A lista já está pronta.`;
}

function diaDaDieta(rec: DayRecord | undefined): Pick<DietDay, 'eaten' | 'skip'> { const d = (rec?.diet ?? {}) as Partial<DietDay>; return { eaten: d.eaten ?? {}, skip: d.skip ?? {} }; }
export function textoDaComida(state: StateV3, day: DayIso, hora: string): { body: string; meal?: MealKey } {
 const diet = state.catalog.diet as Record<MealKey, DietOption[]>, [h, m] = hora.split(':').map(Number);
 const meal = proximaRefeicao({ meals: visibleMeals(diet), dia: diaDaDieta(state.history.days[day]), minuto: h! * 60 + m!, treinou: false });
 if (!meal) return { body: 'As refeições de hoje já estão anotadas.' };
 // Dia de treino ou descanso muda as opções; na dúvida (dias à frente), as do dia de treino.
 const ops = opcoesDoDia(diet[meal] ?? [], 'academia'), nomes = ops.slice(0, 3).map((o, i) => minusculo(nomeParaEscolher(o, i, ops.length)));
 return { meal, body: nomes.length ? `${NOME_REFEICAO[meal]}: ${ultima(nomes, 'ou')}?` : `${NOME_REFEICAO[meal]}: o que vai ser hoje?` };
}

const CONTA: [('academia' | 'jiu' | 'volei' | 'esporte'), string, string][] = [['academia', 'academia', 'academias'], ['jiu', 'jiu-jitsu', 'jiu-jitsu'], ['volei', 'vôlei', 'vôlei'], ['esporte', 'esporte', 'esportes']];
/** Domingo: o que foi feito e o que vem primeiro na semana seguinte. */
export function textoDaSemana(state: StateV3, domingo: DayIso): string {
 const { dias } = semanaDeAtividades({ days: state.history.days, today: domingo });
 const partes = CONTA.map(([k, um, varios]) => { const n = dias.reduce((t, d) => t + Number(d.atividades.includes(k)), 0); return n ? `${n} ${n === 1 ? um : varios}` : ''; }).filter(Boolean);
 // O primeiro treino que o "E hoje?" vai sugerir na semana seguinte.
 const s = Array.from({ length: 7 }, (_, i) => sugestaoDeHoje(state, addDays(domingo, i + 1))).find(x => x.tipo === 'treino');
 const proximo = s?.tipo === 'treino' ? state.catalog.plan.sess[s.id]?.name : undefined;
 const fim = proximo ? `${proximo} é o primeiro da próxima.` : 'Segunda começa outra.';
 return partes.length ? `Sua semana: ${ultima(partes, 'e')}. ${fim}` : `Segunda começa outra semana.${proximo ? ` ${proximo} é o primeiro.` : ''}`;
}

export function buildPushSummary(state: StateV3, today: DayIso, times: ReminderTimes): ResumoPush {
 const out: ResumoPush = { v: 2, treino: {}, dieta: {}, semana: {} };
 for (let i = 0; i < DIAS_DE_TEXTO; i++) {
  const day = addDays(today, i);
  if (times.treino) out.treino[day] = cortar(textoDoTreino(state, day, times.treino));
  if (times.dieta) { const c = textoDaComida(state, day, times.dieta); out.dieta[day] = { ...c, body: cortar(c.body) }; }
 }
 if (times.semana) { const domingo = addDays(mondayOf(today), 6); for (const d of [domingo, addDays(domingo, 7)]) out.semana[d] = cortar(textoDaSemana(state, d)); }
 return out;
}

/**
 * Até que dia o aviso de treino deve ficar quieto: hoje, quando o dia já foi respondido, ou amanhã, com "Amanhã: não". De noite o aviso fala de amanhã, então
 * só fica quieto quando amanhã já foi combinado. É só uma data; o motivo não sai do aparelho.
 */
export function pausaDoTreino(state: StateV3, today: DayIso, hora: string | undefined): DayIso | undefined {
 if (!hora) return undefined;
 const { days } = state.history;
 if (hora >= NOITE) return days[today]?.amanha !== undefined ? today : undefined;
 if (days[today]?.amanha === 'nao') return addDays(today, 1);
 return atividadesDoDia(days[today]).length > 0 || diaFechado(days, today) ? today : undefined;
}
