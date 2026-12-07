import type { Payload } from '../application/repository';
import { addDays, mondayOf, type DayIso } from './calendar';
import { formatSigned, measureSeries } from './evolution';
import type { MuscleGroup } from './muscleGroups';
import { MUSCLE_GROUPS } from './muscleGroups';
import { ehDoMes, type RecordeDeCarga } from './recordesCarga';
import { groupRange, groupStatus, type GroupStatus } from './weeklySets';
import type { Experience } from './onboardingAnswers';

// Evolução do redesenho v2 (R4, html/r4/01; T5). Contas da tela: período, peso, gráfico, recordes do período e
// as linhas de "Séries por grupo". As regras são as de evolution.ts, records.ts e weeklySets.ts.

export type Periodo = 'semana' | 'mes' | '3meses';
export const PERIODOS: readonly { id: Periodo; label: string }[] = [{ id: 'semana', label: 'Semana' }, { id: 'mes', label: 'Mês' }, { id: '3meses', label: '3 meses' }];
export const DIAS_DO_PERIODO: Readonly<Record<Periodo, number>> = { semana: 7, mes: 30, '3meses': 90 };
export const faixaDoPeriodo = (p: Periodo, hoje: DayIso) => ({ from: addDays(hoje, -DIAS_DO_PERIODO[p]), to: hoje });

const KG = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** "70,0 kg". */
export const kgTexto = (kg: number) => `${KG.format(kg)} kg`;

export interface PesoDoPeriodo {
 /** Último peso registrado até hoje (de qualquer data). */
 atual: number | null;
 serie: { day: DayIso; kg: number }[];
 /** Do primeiro ao último peso do período; null com menos de 2 registros no período. */
 variacao: number | null;
 /** "−1,2 kg em 30 dias". */
 texto: string | null;
}

export function pesoDoPeriodo(medidas: Record<string, Payload>, p: Periodo, hoje: DayIso): PesoDoPeriodo {
 const todos = measureSeries(medidas ?? {}, { from: '1900-01-01', to: hoje }, 'p');
 const faixa = faixaDoPeriodo(p, hoje);
 const serie = todos.filter(x => x.day >= faixa.from).map(x => ({ day: x.day, kg: x.value }));
 const variacao = serie.length >= 2 ? Math.round((serie[serie.length - 1]!.kg - serie[0]!.kg) * 10) / 10 : null;
 return { atual: todos.length ? todos[todos.length - 1]!.value : null, serie, variacao, texto: variacao === null ? null : `${formatSigned(variacao, 'kg')} em ${DIAS_DO_PERIODO[p]} dias` };
}

const utc = (d: DayIso) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y!, m! - 1, dd!); };
/** Pontos do gráfico (326 × 84 do desenho): x pela data no período, y do maior (topo, 18) ao menor peso (60). */
export function pontosDoGrafico(serie: readonly { day: DayIso; kg: number }[], faixa: { from: DayIso; to: DayIso }, largura = 326): { x: number; y: number }[] {
 const t0 = utc(faixa.from), dt = Math.max(1, utc(faixa.to) - t0);
 const kgs = serie.map(p => p.kg), max = Math.max(...kgs), min = Math.min(...kgs);
 return serie.map(p => ({ x: Math.round(((utc(p.day) - t0) / dt) * largura * 10) / 10, y: max === min ? 39 : Math.round((18 + ((max - p.kg) / (max - min)) * 42) * 10) / 10 }));
}

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const curta = (d: DayIso) => `${Number(d.slice(8, 10))} ${MES[Number(d.slice(5, 7)) - 1]}`;
/** Datas embaixo do gráfico: começo, meio e fim do período ("18 nov", "2 dez", "18 dez"). */
export function datasDoGrafico(faixa: { from: DayIso; to: DayIso }): [string, string, string] {
 const meio = addDays(faixa.from, Math.round((utc(faixa.to) - utc(faixa.from)) / 86400000 / 2));
 return [curta(faixa.from), curta(meio), curta(faixa.to)];
}

/** Recordes novos no período: Semana = desde segunda; Mês = este mês; 3 meses = últimos 90 dias. */
export function recordesDoPeriodo(lista: readonly RecordeDeCarga[], p: Periodo, hoje: DayIso): RecordeDeCarga[] {
 if (p === 'mes') return lista.filter(r => ehDoMes(r, hoje));
 const desde = p === 'semana' ? mondayOf(hoje) : addDays(hoje, -DIAS_DO_PERIODO['3meses']);
 return lista.filter(r => r.dia >= desde && r.dia <= hoje);
}
export const NOVOS_NO_PERIODO: Readonly<Record<Periodo, string>> = { semana: 'esta semana', mes: 'este mês', '3meses': 'em 3 meses' };
/** "3 novos este mês · Leg press 140 kg"; sem recorde no período, "Nenhum novo este mês". */
export function linhaDosRecordes(novos: readonly RecordeDeCarga[], p: Periodo): string {
 if (!novos.length) return `Nenhum novo ${NOVOS_NO_PERIODO[p]}`;
 const r = novos[0]!;
 return `${novos.length} ${novos.length === 1 ? 'novo' : 'novos'} ${NOVOS_NO_PERIODO[p]} · ${r.nome} ${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(r.kg)} kg`;
}

/** Texto curto do desenho para cada situação do grupo (weeklySets.ts: abaixo, dentro e acima da faixa). */
export const STATUS_CURTO: Readonly<Record<GroupStatus, string>> = { abaixo: 'abaixo', dentro: 'na faixa', acima: 'acima' };
export interface LinhaDoGrupo { grupo: MuscleGroup; series: number; status: GroupStatus | null; faixa: { min: number; max: number } | null }
/** Uma linha por grupo com séries feitas na semana, na ordem dos grupos; a escala das barras vai até `escala` séries. */
export function linhasDosGrupos(feitas: Partial<Record<MuscleGroup, number>>, previstas: Partial<Record<MuscleGroup, number>>, opts: { experiencia: Experience | null; deload: boolean }): { linhas: LinhaDoGrupo[]; escala: number } {
 const linhas = MUSCLE_GROUPS.filter(g => (feitas[g] ?? 0) > 0).map(g => ({
  grupo: g, series: feitas[g] ?? 0, faixa: groupRange(g, opts.experiencia),
  status: groupStatus({ group: g, sets: feitas[g] ?? 0, experience: opts.experiencia, inProgress: true, deload: opts.deload, planned: previstas[g] ?? null }),
 }));
 const escala = Math.max(20, ...linhas.map(l => Math.max(l.series, l.faixa?.max ?? 0)));
 return { linhas, escala };
}

