import type { AnyDayType } from './dayActivity';
import type { DietDay, DietOption, MealKey } from './diet';
import { LIMITS, type DietTargetDays } from './dietTargets';

// Regras das telas novas da Dieta (T4 do redesenho v2, html/r3). Nenhuma meta ou número de dieta muda aqui:
// só a forma de mostrar a refeição e de ajustar as metas com "−  valor  +".

/** Horário de referência de cada refeição (só um rótulo, não um dado). */
export const HORARIO: Readonly<Record<MealKey, string>> = { cafe: '7h', almoco: '12h', lanche: '16h', pos: 'logo depois do treino', jantar: '20h' };

const nf = new Intl.NumberFormat('pt-BR');
const cerca = (n: number) => Math.round(n / 10) * 10;

/** "2 opções · cerca de 350 kcal" (média das opções, de 10 em 10). */
export function resumoDasOpcoes(options: readonly DietOption[]): string {
 if (!options.length) return 'Sem opções';
 const media = options.reduce((s, o) => s + (Number(o.kcal) || 0), 0) / options.length;
 return `${options.length} ${options.length === 1 ? 'opção' : 'opções'} · cerca de ${nf.format(cerca(media))} kcal`;
}

const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------- opções do tipo de dia (T5.1 a) ----------
// O cardápio do assistente (mealPlan.ts, ADR 013) guarda em cada refeição uma opção por tipo de dia: chave "t1"
// (nome "Dia de treino") e "d1" (nome "Dia de descanso"). As telas mostram só a do tipo de dia de hoje. As chaves e os
// nomes são os de PLAN_DAY_KEY e PLAN_DAY_NAME (copiados aqui porque mealPlan.ts só carrega sob demanda; um teste confere).
export const CHAVE_DO_DIA = { treino: 't1', descanso: 'd1' } as const;
export const NOMES_DO_DIA: readonly string[] = ['Dia de treino', 'Dia de descanso'];
const porTipo = (o: DietOption) => o.key === CHAVE_DO_DIA.treino || o.key === CHAVE_DO_DIA.descanso;

/**
 * Opções da refeição para o tipo de dia. No cardápio do assistente, fica a opção do tipo de dia de hoje (descanso usa
 * "d1"; perna, academia e atividades usam "t1") e, depois dela, as opções que a pessoa criou. Outros cardápios ficam como estão.
 * Nenhum número muda: é só o que a tela mostra.
 */
export function opcoesDoDia(options: readonly DietOption[], type: AnyDayType): DietOption[] {
 if (!options.some(porTipo)) return [...options];
 const chave = type === 'descanso' ? CHAVE_DO_DIA.descanso : CHAVE_DO_DIA.treino;
 const doDia = options.filter(o => o.key === chave);
 return [...(doDia.length ? doDia : options.filter(porTipo)), ...options.filter(o => !porTipo(o))];
}

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** Nome da opção na tela: o nome dela, ou "Opção A/B/C" (pela posição) quando não tem nome ou o nome é o do tipo de dia. */
export function nomeDaOpcao(option: Pick<DietOption, 'name'>, indice: number): string {
 const nome = option.name?.trim();
 return nome && !NOMES_DO_DIA.includes(nome) ? nome : `Opção ${LETRAS[indice] ?? indice + 1}`;
}

export interface LinhaDaRefeicao { titulo: string; detalhe: string; registrada: boolean; escolhida: DietOption | null }
/**
 * Linha da refeição na Dieta do dia (`options` já do tipo de dia, de `opcoesDoDia`): registrada mostra o que foi comido
 * ("480 kcal · 32 g proteína"); escolhida sem registro mostra a opção; sem escolha, as duas opções ("Iogurte com aveia ou
 * sanduíche"), a única opção, ou "Opção do dia ainda não escolhida".
 */
export function linhaDaRefeicao(options: readonly DietOption[], day: DietDay, meal: MealKey): LinhaDaRefeicao {
 const escolhida = options.find(o => o.key === day.pick[meal]) ?? null;
 const registrada = Boolean(day.eaten[meal]);
 const comida = registrada ? day.consumed?.[meal] ?? escolhida : escolhida;
 if (comida) {
  const outra = registrada && day.consumed?.[meal]?.key === 'outra';
  const i = options.findIndex(o => o.key === comida.key);
  const titulo = outra ? comida.name : nomeDaOpcao(comida, Math.max(0, i));
  return { titulo, detalhe: `${nf.format(Math.round(comida.kcal))} kcal · ${nf.format(Math.round(comida.p))} g proteína`, registrada, escolhida: outra ? null : options.find(o => o.key === comida.key) ?? escolhida };
 }
 const titulo = options.length === 2 ? `${nomeDaOpcao(options[0], 0)} ou ${minuscula(nomeDaOpcao(options[1], 1))}` : options.length === 1 ? nomeDaOpcao(options[0], 0) : 'Opção do dia ainda não escolhida';
 return { titulo, detalhe: resumoDasOpcoes(options), registrada, escolhida: null };
}

/** "Comi outra coisa": nome e kcal opcional, guardados como a cópia consumida de hoje (`consumed`), chave "outra". */
export function comiOutraCoisa(day: DietDay, meal: MealKey, nome: string, kcal: number | null): DietDay {
 const name = nome.trim() || 'Outra coisa';
 return { ...day, eaten: { ...day.eaten, [meal]: true }, consumed: { ...day.consumed, [meal]: { key: 'outra', name, kcal: kcal && kcal > 0 ? Math.round(kcal) : 0, p: 0, c: 0, g: 0 } } };
}

/** "Hoje · dia de treino": musculação (perna ou academia) é treino; as atividades têm o próprio nome. */
export function tipoDoDiaTexto(type: AnyDayType): string {
 if (type === 'perna' || type === 'academia') return 'dia de treino';
 if (type === 'descanso') return 'dia de descanso';
 if (type === 'jiujitsu') return 'dia de jiu-jitsu';
 if (type === 'volei') return 'dia de vôlei';
 return 'dia de esporte';
}

// ---------- Metas (html/r3/04): "Dia de treino | Dia de descanso" ----------
export type GrupoMeta = 'treino' | 'descanso';
type Linha = { kcal: number; carbs: number };
/** Tipos de dia de cada grupo. Esporte entra no treino só quando tem meta própria (sem ela, segue o vôlei). */
export const TIPOS_DO_GRUPO: Readonly<Record<GrupoMeta, readonly AnyDayType[]>> = { treino: ['academia', 'perna', 'jiujitsu', 'volei', 'esporte'], descanso: ['descanso'] };
/** Passo de cada "−  +". Os limites são os de hoje (`LIMITS`). */
export const PASSO = { kcal: 50, carbs: 5, protein: 5, fat: 5, water: LIMITS.water.step } as const;

const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const linhaDe = (days: DietTargetDays, t: AnyDayType): Linha | undefined => (t === 'esporte' ? days.esporte : days[t]);

/** Valor mostrado no grupo: o tipo de hoje, se for do grupo; senão academia (treino) ou descanso. */
export function metaDoGrupo(days: DietTargetDays, grupo: GrupoMeta, hoje: AnyDayType): Linha {
 if (grupo === 'descanso') return days.descanso;
 const t = TIPOS_DO_GRUPO.treino.includes(hoje) ? hoje : 'academia';
 return (t === 'esporte' ? days.esporte ?? days.volei : linhaDe(days, t)) ?? days.academia;
}

/** "−" ou "+" em calorias ou carboidrato: todos os tipos do grupo mudam pelo mesmo passo (as diferenças entre eles ficam). */
export function mudarNoGrupo(days: DietTargetDays, grupo: GrupoMeta, campo: 'kcal' | 'carbs', direcao: 1 | -1): DietTargetDays {
 const next = { ...days } as DietTargetDays & Record<string, Linha>;
 const lim = LIMITS[campo];
 for (const t of TIPOS_DO_GRUPO[grupo]) {
  const row = linhaDe(days, t);
  if (row) next[t] = { ...row, [campo]: limitar(row[campo] + direcao * PASSO[campo], lim.min, lim.max) };
 }
 return next;
}

export const mudarProteina = (g: number, direcao: 1 | -1) => limitar(g + direcao * PASSO.protein, LIMITS.protein.min, LIMITS.protein.max);
export const mudarGordura = (g: number, direcao: 1 | -1) => limitar(g + direcao * PASSO.fat, LIMITS.fat.min, LIMITS.fat.max);
export const mudarAgua = (l: number, direcao: 1 | -1) => limitar(Math.round((l + direcao * PASSO.water) * 2) / 2, LIMITS.water.min, LIMITS.water.max);

/** Os outros tipos do grupo que a rotina usa e têm calorias diferentes do valor mostrado ("Perna 2.050 kcal"). */
export function outrosTiposDoGrupo(days: DietTargetDays, grupo: GrupoMeta, mostrado: AnyDayType, usados: readonly AnyDayType[]): { tipo: AnyDayType; kcal: number }[] {
 const base = metaDoGrupo(days, grupo, mostrado).kcal;
 return TIPOS_DO_GRUPO[grupo].filter(t => usados.includes(t))
  .map(t => ({ tipo: t, kcal: (t === 'esporte' ? days.esporte ?? days.volei : linhaDe(days, t)!).kcal }))
  .filter(x => x.kcal !== base);
}
