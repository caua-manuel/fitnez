import type { AnyDayType } from './dayActivity';
import type { DietDay, DietOption, MealKey } from './diet';
import { semEstimativa, type Consumed } from './diet';
import { LIMITS, type DietTargetDays } from './dietTargets';

// Regras das telas novas da Dieta (T4 do redesenho v2, html/r3). Nenhuma meta ou número de dieta muda aqui:
// só a forma de mostrar a refeição e de ajustar as metas com "−  valor  +".

/** Horário de referência de cada refeição (só um rótulo, não um dado). */
export const HORARIO: Readonly<Record<MealKey, string>> = { cafe: '7h', almoco: '12h', lanche: '16h', pos: 'logo depois do treino', jantar: '20h' };

const nf = new Intl.NumberFormat('pt-BR');
const cerca = (n: number) => Math.round(n / 10) * 10;

/** "2 opções · cerca de 350 kcal" (média das opções, de 10 em 10); com uma opção só, "cerca de 240 kcal" (T5.2). */
export function resumoDasOpcoes(options: readonly DietOption[]): string {
 if (!options.length) return 'Sem opções';
 const media = options.reduce((s, o) => s + (Number(o.kcal) || 0), 0) / options.length;
 const kcal = `cerca de ${nf.format(cerca(media))} kcal`;
 return options.length === 1 ? kcal : `${options.length} opções · ${kcal}`;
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

// ---------- nome do prato e porções (T5.2) ----------
/** Palavras de preparo que saem do nome curto ("Peito de frango grelhado" → "Peito de frango"). */
const PREPARO = new Set(['cozido', 'cozida', 'grelhado', 'grelhada', 'assado', 'assada', 'refogado', 'refogada', 'drenado', 'drenada', 'moído', 'moída', 'fatiado', 'fatiada', 'torrado', 'torrada', 'desnatado', 'semidesnatado', 'natural', 'concentrado', 'texturizada', 'firme']);
/** Acompanhamentos que não dão nome ao prato. */
const ACOMPANHAMENTO = /^(azeite|mel|salada)\b/i;
/** Nome do alimento sem a medida, sem o preparo e sem "em lata" ou "sem pele": "Sardinha em lata drenada (1 lata = 85 g): 85 g" → "Sardinha". */
export function nomeCurto(item: string): string {
 const nome = item.split(':')[0].replace(/\s*\([^)]*\)/g, '').replace(/\s+(em|sem)\s.*$/i, '').trim();
 const palavras = nome.split(/\s+/);
 while (palavras.length > 1 && PREPARO.has(palavras[palavras.length - 1].toLowerCase())) palavras.pop();
 return palavras.join(' ');
}
/** Os 2 primeiros alimentos que dão nome ao prato (sem acompanhamento nem repetição): [nome curto, item]. */
function principais(items: readonly string[]): [string, string][] {
 const vistos = new Set<string>();
 const out: [string, string][] = [];
 for (const item of items) {
  const nome = nomeCurto(item);
  if (!nome || ACOMPANHAMENTO.test(nome) || vistos.has(nome)) continue;
  vistos.add(nome);
  out.push([nome, item]);
 }
 return out.slice(0, 2);
}
/** Nome do prato pelos 2 alimentos principais da opção: "Sardinha com aveia". Sem itens: "". */
export function nomeDoPrato(option: Pick<DietOption, 'items'>): string {
 const nomes = principais(option.items).map(([n]) => n);
 return nomes.length === 2 ? `${nomes[0]} com ${minuscula(nomes[1])}` : nomes[0] ?? '';
}

// ---------- foto do prato (T5.3) ----------
const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/**
 * Fotos de public/img/meal e o que aparece em cada uma: o alimento de destaque e os outros. Conferidas uma a uma; se uma
 * foto mudar, esta lista muda junto.
 */
export const FOTOS_DE_PRATO: readonly { arquivo: string; destaque: RegExp; outros: readonly RegExp[] }[] = [
 { arquivo: 'cafe', destaque: /\baveia\b/, outros: [/\bbanana/, /mirtilo|frutas vermelhas/] },
 { arquivo: 'cafe-A', destaque: /\bovos?\b/, outros: [/\bpao\b/, /\bbanana/] },
 { arquivo: 'lanche', destaque: /\biogurte/, outros: [/granola/, /morango/] },
 { arquivo: 'almoco', destaque: /\bfrango\b/, outros: [/salada|folhas|alface|tomate/] },
 { arquivo: 'almoco-A', destaque: /\bfrango\b/, outros: [/\barroz\b/, /\bfeijao\b/, /salada|folhas|alface|tomate/] },
 { arquivo: 'jantar', destaque: /\bsalmao\b/, outros: [/abobora|batata[- ]doce|cenoura/, /brocolis/] },
];
/**
 * Foto que combina com o prato: o alimento de destaque da foto está no prato e os alimentos principais do prato aparecem
 * na foto. Entre as que combinam, fica a que mostra menos coisa fora do prato. Nenhuma combina: null (a tela mostra o
 * Frango). Assim a foto nunca contradiz o prato (sardinha com aveia não mostra granola com morango).
 */
export function fotoDoPrato(items: readonly string[]): string | null {
 const textos = items.map(semAcento);
 const temNoPrato = (re: RegExp) => textos.some(t => re.test(t));
 const nomes = principais(items).map(([, item]) => semAcento(item));
 if (!nomes.length) return null;
 let melhor: string | null = null;
 let nota = -Infinity;
 for (const foto of FOTOS_DE_PRATO) {
  const naFoto = [foto.destaque, ...foto.outros];
  if (!temNoPrato(foto.destaque) || !nomes.every(n => naFoto.some(re => re.test(n)))) continue;
  const n = foto.outros.reduce((soma, re) => soma + (temNoPrato(re) ? 1 : -1), 0);
  if (n > nota) { melhor = foto.arquivo; nota = n; }
 }
 return melhor;
}

/**
 * Nome da opção na tela (T5.2): o nome que a pessoa deu; sem nome (ou com o nome do tipo de dia do cardápio gerado),
 * com uma opção só, o nome do prato; com mais de uma, "Opção A/B/C" pela posição.
 */
export function nomeDaOpcao(option: Pick<DietOption, 'name'> & { items?: readonly string[] }, indice: number, total: number): string {
 const nome = option.name?.trim();
 if (nome && !NOMES_DO_DIA.includes(nome)) return nome;
 const letra = `Opção ${LETRAS[indice] ?? indice + 1}`;
 return total === 1 ? nomeDoPrato({ items: [...(option.items ?? [])] }) || letra : letra;
}

/** Nome para escolher ou registrar: o da opção ou, quando seria só "Opção A", o prato montado pelos itens. */
export function nomeParaEscolher(o: Pick<DietOption, 'name'> & { items?: readonly string[] }, indice: number, total: number): string {
 const nome = nomeDaOpcao(o, indice, total);
 return /^Opção \S+$/.test(nome) ? nomeDoPrato({ items: [...(o.items ?? [])] }) || nome : nome;
}
/** Os pratos da refeição numa linha: "Iogurte com aveia, sanduíche ou sopa"; com mais de 3, "… e mais 2". */
function pratosDaRefeicao(options: readonly DietOption[]): string {
 const pratos = [...new Set(options.map((o, i) => nomeParaEscolher(o, i, options.length)))];
 if (pratos.length <= 1) return pratos[0] ?? 'Sem opções no cardápio';
 if (pratos.some(n => /,| ou /.test(n))) return pratos.length > 3 ? `${pratos[0]} · ${pratos[1]} · e mais ${pratos.length - 2}` : pratos.join(' · ');
 const nomes = pratos.map((n, i) => i ? minuscula(n) : n);
 return nomes.length > 3 ? `${nomes[0]}, ${nomes[1]} e mais ${nomes.length - 2}` : `${nomes.slice(0, -1).join(', ')} ou ${nomes[nomes.length - 1]}`;
}

/** Opção que "Registrar" e "Comi esta opção" usam: a escolhida, ou a única que existe. */
export function opcaoParaRegistrar<T extends DietOption>(options: readonly T[], pick: string | undefined): T | undefined {
 return options.find(o => o.key === pick) ?? (options.length === 1 ? options[0] : undefined);
}

const UNIDADE_PLURAL: Readonly<Record<string, string>> = { lata: 'latas', concha: 'conchas', fatia: 'fatias' };
const numeroBr = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
/**
 * Porção sem repetir a medida (T5.2): "Sardinha em lata drenada (1 lata = 85 g): 85 g" → "Sardinha em lata drenada: 1 lata
 * (85 g)"; "Aveia em flocos (30 g = 3 col. sopa): 20 g" → "Aveia em flocos: 2 col. sopa (20 g)"; "Leite desnatado (ml):
 * 200 ml" → "Leite desnatado: 200 ml". Quando a medida caseira não dá número redondo, fica só "85 g". Só o texto muda.
 */
export function porcaoTexto(item: string): string {
 const m = /^(.*?)(?: \(([^()=]+?) = ([^()]+?)\)| \((ml)\))?: (\d+(?:[.,]\d+)?) (g|ml)(.*)$/.exec(item);
 if (!m) return item;
 const [, nome, esq, dir, , qtdTexto, unidade, resto] = m;
 const qtd = Number(qtdTexto.replace(',', '.'));
 const simples = `${nome}: ${qtdTexto} ${unidade}${resto}`;
 if (!esq || !dir) return simples;
 const gramas = (t: string) => { const g = /^(\d+(?:[.,]\d+)?) (g|ml)$/.exec(t.trim()); return g && g[2] === unidade ? Number(g[1].replace(',', '.')) : null; };
 const [base, caseira] = gramas(dir) !== null ? [gramas(dir)!, esq.trim()] : gramas(esq) !== null ? [gramas(esq)!, dir.trim()] : [null, ''];
 const c = /^(\d+(?:\/\d+)?)\s+(.+)$/.exec(caseira);
 if (base === null || !c) return simples;
 const [n, d] = c[1].split('/').map(Number);
 const k = (qtd / base) * (d ? n / d : n);
 if (k <= 0 || Math.abs(k * 2 - Math.round(k * 2)) > 1e-9) return simples;
 const singular = c[2].replace(/^(lata|concha|fatia)s$/, '$1');
 const un = k > 1 ? UNIDADE_PLURAL[singular] ?? singular : singular;
 const qtdCaseira = k === n / (d || 1) && k !== Math.round(k) ? c[1] : numeroBr(k);
 return `${nome}: ${qtdCaseira} ${un} (${qtdTexto} ${unidade})${resto}`;
}

export interface LinhaDaRefeicao { titulo: string; detalhe: string; registrada: boolean; escolhida: DietOption | null }
/**
 * Linha da refeição na Dieta do dia (`options` já do tipo de dia, de `opcoesDoDia`): registrada mostra o que foi comido
 * ("480 kcal · 32 g proteína"); escolhida sem registro mostra a opção; sem escolha, os nomes dos pratos.
 */
export function linhaDaRefeicao(options: readonly DietOption[], day: DietDay, meal: MealKey): LinhaDaRefeicao {
 const escolhida = options.find(o => o.key === day.pick[meal]) ?? null;
 const registrada = Boolean(day.eaten[meal]);
 const comida = registrada ? day.consumed?.[meal] ?? escolhida : escolhida;
 if (comida) {
  const outra = registrada && day.consumed?.[meal]?.key === 'outra';
  const i = options.findIndex(o => o.key === comida.key);
  // Registrada: vale o nome do que foi comido (editar a opção depois não muda o dia registrado). Só quando esse nome é o
  // do tipo de dia (cardápio gerado), o nome vem da opção do cardápio, que tem os itens (a cópia registrada não tem).
  const nomeComido = comida.name?.trim();
  const titulo = outra || (registrada && nomeComido && !NOMES_DO_DIA.includes(nomeComido)) ? comida.name : nomeParaEscolher(i >= 0 ? options[i]! : comida, Math.max(0, i), options.length);
  const detalhe = outra ? detalheDaOutra(day.consumed![meal]!) : `${nf.format(Math.round(comida.kcal))} kcal · ${nf.format(Math.round(comida.p))} g proteína`;
  return { titulo, detalhe, registrada, escolhida: outra ? null : options.find(o => o.key === comida.key) ?? escolhida };
 }
 return { titulo: pratosDaRefeicao(options), detalhe: resumoDasOpcoes(options), registrada, escolhida: null };
}

/** Fora do cardápio só se sabe a caloria digitada; proteína e o resto ninguém informou. */
export const detalheDaOutra = (c: Consumed): string => semEstimativa(c) ? 'sem estimativa' : `${nf.format(Math.round(c.kcal))} kcal`;
export const avisoSemEstimativa = (n: number): string | null => n > 0 ? `${n} ${n === 1 ? 'refeição' : 'refeições'} sem estimativa` : null;

/** "Comi fora": nome e kcal opcional, guardados como a cópia consumida de hoje (`consumed`), chave "outra". */
export function comiOutraCoisa(day: DietDay, meal: MealKey, nome: string, kcal: number | null): DietDay {
 const name = nome.trim() || 'Comi fora';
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
