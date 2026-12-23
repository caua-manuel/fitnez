import type { Payload } from '../application/repository';
import { mondayOf, type DayIso } from './calendar';
import { SPORT_LABEL_DEFAULT, SPORT_LABEL_MAX, sportLabelOf } from './dayActivity';

// Meta e atividades da semana de cada pessoa (issue #34, ADR 028). Campo opcional em `settings.semana`: sem ele, a meta é 5 e
// aparecem jiu-jitsu e vôlei, como para quem já usava o app. Cada meta vale a partir de uma segunda-feira, então mudar a meta
// não mexe nas semanas passadas.

export type AtividadeEscolhida = 'academia' | 'bjj' | 'volei' | 'esporte';
export const ATIVIDADES: readonly AtividadeEscolhida[] = ['academia', 'bjj', 'volei', 'esporte'];
export const META_PADRAO = 5, META_MIN = 1, META_MAX = 7, METAS_MAX = 200;
export interface ConfigSemana { metas: { de: DayIso; n: number }[]; atividades: AtividadeEscolhida[]; /** Nome do "outro esporte" (ex.: Corrida). */ esporte?: string }
type ComSemana = { semana?: ConfigSemana; sched: readonly Payload[] };

/** Meta da semana que começa em `segunda`: a última definida até ela; antes da primeira, a primeira. */
export function metaEm(cfg: ConfigSemana | undefined, segunda: DayIso): number {
 if (!cfg?.metas.length) return META_PADRAO;
 return ([...cfg.metas].reverse().find(m => m.de <= segunda) ?? cfg.metas[0]!).n;
}
export const metaDaSemana = (s: Pick<ComSemana, 'semana'>, dia: DayIso): number => metaEm(s.semana, mondayOf(dia));

/** Muda a meta desta semana em diante. Quem não tinha configuração leva a meta padrão nas semanas de antes. */
export function mudarMeta(cfg: ConfigSemana | undefined, dia: DayIso, n: number): ConfigSemana {
 const de = mondayOf(dia), base = cfg ?? { metas: [{ de: '2000-01-03', n: META_PADRAO }], atividades: ['academia', 'bjj', 'volei'] };
 return { ...base, metas: [...base.metas.filter(m => m.de < de), { de, n: Math.min(META_MAX, Math.max(META_MIN, Math.round(n))) }].slice(-METAS_MAX) };
}

export const nomeDoEsporte = (s: ComSemana): string => s.semana?.esporte?.trim() || sportLabelOf(s.sched.find(d => d?.k === 'esporte'));
export const fazAcademia = (s: ComSemana): boolean => !s.semana || s.semana.atividades.includes('academia') || s.sched.some(d => d?.k === 'gym');

export function comecarSemana(dia: DayIso, atividades: readonly AtividadeEscolhida[], n: number, esporte?: string): ConfigSemana {
 const nome = esporte?.trim().slice(0, SPORT_LABEL_MAX);
 return { metas: mudarMeta({ metas: [], atividades: [] }, dia, n).metas, atividades: ATIVIDADES.filter(a => atividades.includes(a)), ...(atividades.includes('esporte') ? { esporte: nome || SPORT_LABEL_DEFAULT } : {}) };
}

/** Usa a semana sem ter montado um plano: nenhuma tela mostra treino ou cardápio de exemplo. */
export const semPlanoMontado = (s: { semana?: ConfigSemana; startConfirmed?: unknown }): boolean => s.semana !== undefined && s.startConfirmed === false;

/** Mensagem de erro, ou null. Usada na validação do backup. */
export function erroNaSemana(v: unknown): string | null {
 const c = v as Partial<ConfigSemana> | null;
 if (!c || typeof c !== 'object' || !Array.isArray(c.metas) || !Array.isArray(c.atividades)) return 'formato inesperado';
 if (!c.metas.length || c.metas.length > METAS_MAX || !c.metas.every((m, i) => m && /^\d{4}-\d{2}-\d{2}$/.test(m.de) && mondayOf(m.de) === m.de && Number.isInteger(m.n) && m.n >= META_MIN && m.n <= META_MAX && (i === 0 || c.metas![i - 1]!.de < m.de))) return 'metas inválidas';
 if (!c.atividades.every((a, i) => ATIVIDADES.includes(a) && c.atividades!.indexOf(a) === i)) return 'atividades inválidas';
 return c.esporte !== undefined && (typeof c.esporte !== 'string' || c.esporte.length > SPORT_LABEL_MAX * 2) ? 'esporte inválido' : null;
}
