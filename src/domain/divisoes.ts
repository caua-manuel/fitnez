import seed from '../../data/plan.json';
import type { DayRecord, Exercise, Payload } from '../application/repository';
import { ilustracaoId } from './exerciseImages';
import type { ManualDayType, ManualDraft, ManualExercise } from './manualPlan';
import { muscleGroupOf, type MuscleGroup } from './muscleGroups';
import type { Duration, Experience, OnboardingAnswers, Place } from './onboarding';
import { listWorkouts } from './workoutRecord';

// As 6 divisões do dono (docs/redesenho/assets/divisoes-padrao.json, copiado em src/data/divisoes-padrao.json).
// Os números entram exatamente como estão no JSON: nada é arredondado nem "melhorado".

export const DIAS_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'] as const;
export type DiaSemana = (typeof DIAS_SEMANA)[number];
export interface ExercicioJson { nome: string; alternativas: string[]; grupo: string; series: string; reps: string | null; rir: string | null; nota: string | null }
export interface TreinoJson { id: string; nome: string; foco: string; opcional?: boolean; ex: ExercicioJson[] }
export interface DivisaoJson { id: string; nome: string; dias: string; resumo: string; semana: Partial<Record<DiaSemana, string>>; nota?: string; rotativo?: boolean; treinos: TreinoJson[] }
export interface DivisoesJson { versao: number; fonte?: string; divisoes: DivisaoJson[] }

/** Texto acrescentado aos exercícios com "1–2" séries: o plano guarda 2. */
export const NOTA_UMA_OU_DUAS = 'Pode parar em 1 série se estiver cansado.';

/** Nome do JSON → id do catálogo. Os ids que não existem em data/plan.json estão em EXERCICIOS_NOVOS. */
export const NOME_PARA_ID: Readonly<Record<string, string>> = {
 'Supino reto': 'supino', 'Supino máquina': 'supino_maquina', 'Barra fixa pronada': 'barra_pronada',
 'Remada com apoio no peito': 'remada_a', 'Supino inclinado com halteres': 'inclinado', 'Elevação lateral na polia': 'lat_b',
 'Rosca Scott': 'rosca_scott', 'Rosca martelo': 'rosca_martelo', 'Tríceps francês no cabo': 'tri_frances_cabo', 'Tríceps corda': 'tri_a',
 'Leg press': 'leg', 'Hack squat': 'hack', 'Levantamento terra romeno (RDL)': 'stiff', 'Flexora sentada': 'flex_sentada',
 'Cadeira extensora': 'extensora', 'Panturrilha em pé': 'pant_pe', 'Abdução de quadril': 'abducao',
 'Supino inclinado máquina': 'inclinado_maquina', 'Puxada neutra': 'puxada_neutra', 'Remada unilateral máquina': 'remada_unilateral',
 'Crossover': 'crossover', 'Elevação lateral máquina': 'lat_maquina', 'Crucifixo inverso': 'inverso', 'Rosca no cabo': 'rosca_cabo',
 'Rosca inclinada': 'rosca_inclinada', 'Rosca inclinada com halteres': 'rosca_inclinada', 'Tríceps francês': 'tri_b',
 'Hip thrust': 'hip_l', 'Step-up baixo': 'step_baixo', 'Extensão de quadril no banco 45°': 'ext_quadril',
 'Panturrilha sentada': 'pant_sent', 'Pallof press': 'pallof', 'Remada serrote': 'remada_serrote', 'Elevação lateral': 'lat_a',
 'Tríceps barra V': 'tri_barra_v', 'Agachamento livre': 'agach', 'Mesa flexora': 'mesa', 'Flexora deitada': 'mesa',
 'Prancha': 'prancha', 'Dead bug': 'deadbug', 'Desenvolvimento máquina': 'desenv_maquina',
 'Desenvolvimento com halteres': 'desenv_halter', 'Puxada supinada': 'puxada_supinada', 'Remada baixa': 'remada_b',
 'Remada cavalinho': 'remada_cavalinho', 'Crucifixo máquina': 'cruc', 'Rosca direta barra W': 'rosca_barra_w',
 'Face pull': 'face', 'Agachamento guiado': 'agach_guiado', 'Afundo búlgaro': 'bulg', 'Passada reversa': 'passada_reversa',
 'Glute bridge': 'ponte', 'Abdominal na polia': 'abdominal_polia', 'Barra fixa': 'barra', 'Rosca direta': 'rosca_a',
 'Tríceps testa': 'tri_testa', 'Flexão': 'flexao',
};

/** Entradas novas do catálogo (nome, grupo, medida). A ilustração vem de IMAGEM_PROXIMA (exerciseImages.ts). */
export const EXERCICIOS_NOVOS: Readonly<Record<string, { n: string; g: MuscleGroup; m: string }>> = {
 supino_maquina: { n: 'Supino máquina', g: 'peito', m: 'kg' },
 barra_pronada: { n: 'Barra fixa pronada', g: 'costas', m: 'bw' },
 rosca_scott: { n: 'Rosca Scott', g: 'biceps', m: 'kg' },
 rosca_martelo: { n: 'Rosca martelo', g: 'biceps', m: 'kg' },
 tri_frances_cabo: { n: 'Tríceps francês no cabo', g: 'triceps', m: 'kg' },
 hack: { n: 'Hack squat', g: 'quadriceps', m: 'kg' },
 flex_sentada: { n: 'Flexora sentada', g: 'posterior-gluteos', m: 'kg' },
 extensora: { n: 'Cadeira extensora', g: 'quadriceps', m: 'kg' },
 abducao: { n: 'Abdução de quadril', g: 'posterior-gluteos', m: 'kg' },
 inclinado_maquina: { n: 'Supino inclinado máquina', g: 'peito', m: 'kg' },
 puxada_neutra: { n: 'Puxada neutra', g: 'costas', m: 'kg' },
 remada_unilateral: { n: 'Remada unilateral máquina', g: 'costas', m: 'kg' },
 crossover: { n: 'Crossover', g: 'peito', m: 'kg' },
 lat_maquina: { n: 'Elevação lateral máquina', g: 'ombro-lateral', m: 'kg' },
 rosca_cabo: { n: 'Rosca no cabo', g: 'biceps', m: 'kg' },
 rosca_inclinada: { n: 'Rosca inclinada', g: 'biceps', m: 'kg' },
 step_baixo: { n: 'Step-up baixo', g: 'quadriceps', m: 'kg' },
 ext_quadril: { n: 'Extensão de quadril no banco 45°', g: 'posterior-gluteos', m: 'kg' },
 remada_serrote: { n: 'Remada serrote', g: 'costas', m: 'kg' },
 tri_barra_v: { n: 'Tríceps barra V', g: 'triceps', m: 'kg' },
 desenv_maquina: { n: 'Desenvolvimento máquina', g: 'press', m: 'kg' },
 desenv_halter: { n: 'Desenvolvimento com halteres', g: 'press', m: 'kg' },
 puxada_supinada: { n: 'Puxada supinada', g: 'costas', m: 'kg' },
 remada_cavalinho: { n: 'Remada cavalinho', g: 'costas', m: 'kg' },
 rosca_barra_w: { n: 'Rosca direta barra W', g: 'biceps', m: 'kg' },
 agach_guiado: { n: 'Agachamento guiado', g: 'quadriceps', m: 'kg' },
 passada_reversa: { n: 'Passada reversa', g: 'quadriceps', m: 'kg' },
 abdominal_polia: { n: 'Abdominal na polia', g: 'core', m: 'kg' },
 tri_testa: { n: 'Tríceps testa', g: 'triceps', m: 'kg' },
};

const SEED_EX = seed.plan.ex as Record<string, Exercise>;
// Ilustrações que existem em public/img/exercise (um teste confere a lista com a pasta).
export const ILUSTRADOS: ReadonlySet<string> = new Set([
 'afundo', 'afundo_livre', 'agach', 'agach_livre', 'barra', 'bulg', 'copen_l', 'cruc', 'deadbug', 'face',
 'face_elastico', 'farmer', 'flexao', 'flexao_fechada', 'goblet', 'hip_l', 'inclinado', 'inverso', 'joelhos',
 'lat_a', 'lat_b', 'leg', 'med', 'mesa', 'nordic', 'pallof', 'pant_degrau', 'pant_pe', 'pant_sent', 'pescoco',
 'pike', 'ponte', 'ponte_h', 'ponte_uni', 'prancha', 'press_a', 'press_b', 'puxada', 'puxada_elastico',
 'remada_a', 'remada_b', 'remada_mochila', 'roll', 'rosca_a', 'rosca_b', 'salto_l', 'sentar_levantar', 'stiff',
 'stiff_uni', 'supino', 'supino_chao', 'tri_a', 'tri_b', 'ytw',
]);

/** Tem ilustração (direta ou a mais próxima)? Sem ilustração, a interface mostra a inicial do nome. */
export function temIlustracao(id: string): boolean { return ILUSTRADOS.has(ilustracaoId(id)); }

/** Entrada de catálogo de um id usado pelas divisões (semente de data/plan.json ou exercício novo). */
export function exercicioDoCatalogo(id: string): Exercise | null {
 if (Object.hasOwn(EXERCICIOS_NOVOS, id)) {
  const novo = EXERCICIOS_NOVOS[id];
  return { n: novo.n, g: novo.g, m: novo.m, s: [2, 2, 2], r: ['8–12', '8–12', '8–12'] };
 }
 if (Object.hasOwn(SEED_EX, id)) {
  const base = structuredClone(SEED_EX[id]);
  const g = muscleGroupOf(id, base);
  return g ? { ...base, g } : base;
 }
 return null;
}

/** Catálogo com todos os exercícios que as divisões usam (inclusive as alternativas). */
export function catalogoDivisoes(): Record<string, Exercise> {
 const out: Record<string, Exercise> = {};
 for (const id of new Set(Object.values(NOME_PARA_ID))) { const ex = exercicioDoCatalogo(id); if (ex) out[id] = ex; }
 return out;
}

export function idDoNome(nome: string): string | null { return Object.hasOwn(NOME_PARA_ID, nome) ? NOME_PARA_ID[nome] : null; }

/** "1–2" → { series: 2, min: 1 }; "3" → { series: 3 }. */
export function seriesDoJson(texto: string): { series: number; min?: number } {
 const partes = texto.split('–').map(t => Number(t.trim()));
 if (partes.length === 2) return { series: partes[1], min: partes[0] };
 return { series: partes[0] };
}

const TIPO_POR_NOME: [RegExp, ManualDayType][] = [[/full body/i, 'inteiro'], [/lower|legs|perna|membros/i, 'pernas'], [/push|peito/i, 'empurrar'], [/pull|costas/i, 'puxar'], [/upper|tronco/i, 'superior']];
export function tipoDoTreino(nome: string): ManualDayType { return TIPO_POR_NOME.find(([re]) => re.test(nome))?.[1] ?? 'outro'; }

/**
 * Um exercício do JSON vira um item do rascunho com a prescrição exata. T5.4: `rirPorExercicio` diz se a origem dá RIR
 * exercício por exercício (Upper/Lower, Por grupos, o chip Core); lá, o exercício sem RIR no JSON (Pallof press, Prancha)
 * fica marcado `semRir` e não recebe o RIR da semana. As divisões sem RIR em nenhum exercício (Full body, PPL,
 * Tronco/Membros) continuam com o RIR da semana, que traz a sequência de segurança dos iniciantes (nunca abaixo de 2).
 */
export function itemDoJson(ex: ExercicioJson, key: number, rirPorExercicio = false): ManualExercise {
 const id = idDoNome(ex.nome);
 if (!id) throw new Error(`Exercício sem ligação no catálogo: ${ex.nome}`);
 const { series, min } = seriesDoJson(ex.series);
 const reps = ex.reps ?? '';
 const alt = ex.alternativas.map(nome => idDoNome(nome)).filter((v): v is string => !!v);
 return {
  key, sourceId: id, name: ex.nome,
  prescription: { sets: [series, series, series], reps: [reps, reps, reps] },
  ...(min !== undefined ? { setsMin: min } : {}),
  ...(ex.rir ? { rir: ex.rir } : rirPorExercicio ? { semRir: true as const } : {}),
  ...(alt.length ? { alt, altNames: [...ex.alternativas] } : {}),
  ...(ex.nota ? { note: ex.nota } : {}),
 };
}

/** Semana sugerida da divisão: índice do treino em cada dia (segunda = 0), ou null. */
export function semanaDaDivisao(div: DivisaoJson): (number | null)[] {
 return DIAS_SEMANA.map(dia => {
  const id = div.semana[dia];
  const i = id ? div.treinos.findIndex(t => t.id === id) : -1;
  return i < 0 ? null : i;
 });
}

// ---------- Qual treino cai em cada dia (T5.2: fonte única) ----------
// A rotina gravada (settings.sched) diz o treino de cada dia da semana; a troca do dia (over) e o treino que a pessoa
// realmente fez ou começou valem por cima dela. Início, aba Treino, Dieta (tipo do dia e dica da refeição) e Plano pronto
// leem daqui, para nenhuma tela dizer um treino e outra tela outro.

/** Treino da rotina num dia da semana (segunda = 0), ou null. */
export function treinoDaRotina(sched: readonly Payload[], dia: number): string | null {
 const d = sched[dia] as { k?: string; s?: unknown } | undefined;
 return d?.k === 'gym' && typeof d.s === 'string' ? d.s : null;
}

/**
 * Treino do dia: o da rotina, ou a troca gravada (over); se a pessoa fez ou começou outro treino nesse dia, vale o que
 * ela fez (concluído antes de começado). Sem treino: null.
 */
export function treinoDoDia(sched: readonly Payload[], dia: number, registro?: DayRecord | null): string | null {
 const over = typeof registro?.over === 'string' && registro.over ? registro.over : null;
 const previsto = over ?? treinoDaRotina(sched, dia);
 const feitos = listWorkouts(registro);
 if (!feitos.length || (previsto && feitos.some(w => w.sessionId === previsto))) return previsto;
 return (feitos.find(w => w.status === 'done') ?? feitos[0]).sessionId;
}

/**
 * T5.3: os dias livres vêm primeiro. Se a semana do distribuidor quebra uma regra de pernas (ADR 012: pernas nunca no dia
 * nem na véspera de atividade fixa; treinos com pernas nunca em dias seguidos), procura nos dias livres outra semana com os
 * mesmos treinos que respeite as regras. Prefere, nesta ordem: sem treino no domingo, manter os dias da base, manter o
 * treino de cada dia, começar mais cedo. Sem semana assim, fica a base. Não muda a ordem A/B: quem chama ajusta depois.
 */
export function semanaDentroDasRegras(base: readonly (number | null)[], ocupado: readonly boolean[], ehPerna: (t: number) => boolean, temPerna: (t: number) => boolean): (number | null)[] {
 const valida = (w: readonly (number | null)[]) => w.every((t, d) => {
  if (t === null) return true;
  if (ocupado[d]) return false;
  if (ehPerna(t) && ocupado[(d + 1) % 7]) return false;
  const prox = w[(d + 1) % 7];
  return !(temPerna(t) && prox !== null && prox !== undefined && temPerna(prox));
 });
 if (valida(base)) return [...base];
 const treinos = base.filter((t): t is number => t !== null);
 const livres = [0, 1, 2, 3, 4, 5, 6].filter(d => !ocupado[d]);
 /** Comparação em ordem: o primeiro critério diferente decide. */
 const menor = (a: number[], b: number[]) => { const i = a.findIndex((x, j) => x !== b[j]); return i >= 0 && a[i] < b[i]; };
 let melhor: (number | null)[] | null = null;
 let nota: number[] = [];
 const w: (number | null)[] = Array(7).fill(null);
 const usados = treinos.map(() => false);
 const distribuir = (dias: number[], i: number) => {
  if (i === dias.length) {
   if (!valida(w)) return;
   const n = [w[6] !== null ? 1 : 0, -dias.filter(d => base[d] !== null).length, -dias.filter(d => base[d] === w[d]).length, dias[0]];
   if (!melhor || menor(n, nota)) { melhor = [...w]; nota = n; }
   return;
  }
  const vistos = new Set<number>();
  treinos.forEach((t, j) => {
   if (usados[j] || vistos.has(t)) return;
   vistos.add(t); usados[j] = true; w[dias[i]] = t;
   distribuir(dias, i + 1);
   usados[j] = false; w[dias[i]] = null;
  });
 };
 const combinar = (ini: number, escolhidos: number[]) => {
  if (escolhidos.length === treinos.length) { distribuir(escolhidos, 0); return; }
  for (let k = ini; k < livres.length; k++) combinar(k + 1, [...escolhidos, livres[k]]);
 };
 if (treinos.length && treinos.length <= livres.length) combinar(0, []);
 return melhor ?? [...base];
}

/** A origem dá RIR exercício por exercício (algum exercício tem RIR no JSON)? */
export function rirPorExercicio(treinos: readonly TreinoJson[]): boolean { return treinos.some(t => t.ex.some(e => !!e.rir)); }

/** Rascunho editável a partir de uma divisão do dono (Montar → Semana → Revisão). */
export function rascunhoDaDivisao(div: DivisaoJson, perfil: { experience: Experience; duration: Duration; place: Place }): ManualDraft {
 let key = 1;
 const days = div.treinos.map(t => ({
  name: t.nome, type: tipoDoTreino(t.nome), ...(t.foco ? { focus: t.foco } : {}), ...(t.opcional ? { optional: true } : {}),
  exercises: t.ex.map(ex => itemDoJson(ex, key++, rirPorExercicio(div.treinos))),
 }));
 return { ...perfil, days, nextExercise: key, week: semanaDaDivisao(div), title: div.nome, origin: div.id };
}

export function totalExercicios(div: DivisaoJson): number { return div.treinos.reduce((n, t) => n + t.ex.length, 0); }

/** Rótulo do treino com "· opcional" quando for o caso. */
export function rotuloTreino(t: { nome: string; opcional?: boolean }): string { return t.opcional ? `${t.nome} · opcional` : t.nome; }

/** "2 × 5–8", "1–2 × 12–15" ou "2 séries" (sem repetições no JSON). */
export function prescricaoTexto(series: string, reps: string | null): string { return reps ? `${series} × ${reps}` : `${series} ${series === '1' ? 'série' : 'séries'}`; } // T5.5: "1 série"

/**
 * Divisão recomendada pelas respostas guardadas (R5, seção 2). Sem respostas: nenhuma.
 * 2 ou 3 dias → Full body; 4 dias com atividade fixa ou dor no joelho → Upper / Lower + esporte; 4 dias → Upper / Lower; 5 ou 6 → PPL.
 */
export function recomendarDivisao(answers: Pick<OnboardingAnswers, 'daysPerWeek' | 'activities' | 'pains'> | null | undefined): string | null {
 if (!answers) return null;
 const dias = answers.daysPerWeek;
 if (dias <= 3) return 'full-body';
 if (dias >= 5) return 'ppl';
 const fixa = (answers.activities ?? []).some(a => (a.days ?? []).length > 0);
 return fixa || answers.pains?.includes('joelho') ? 'upper-lower-esporte' : 'upper-lower';
}

/** Chips de "Criar minha divisão" (R5, seção 4): treinos já preenchidos tirados das divisões do dono. */
export const CHIPS_CRIAR = ['Upper', 'Lower', 'Full body', 'Push', 'Pull', 'Legs', 'Braços', 'Core'] as const;
export type ChipCriar = (typeof CHIPS_CRIAR)[number];
const ORIGEM_CHIP: Record<Exclude<ChipCriar, 'Core'>, [string, string]> = {
 Upper: ['upper-lower', 'ua'], Lower: ['upper-lower', 'la'], 'Full body': ['full-body', 'a'],
 Push: ['ppl', 'push'], Pull: ['ppl', 'pull'], Legs: ['ppl', 'legs'], Braços: ['tronco-membros', 'extra'],
};
/** Core (R5, seção 4): os 4 com 2 séries; reps "10–15" no Abdominal e no Pallof; os outros sem repetições. */
export const TREINO_CORE: TreinoJson = {
 id: 'core', nome: 'Core', foco: '', ex: [
  { nome: 'Prancha', alternativas: [], grupo: 'core', series: '2', reps: null, rir: null, nota: null },
  { nome: 'Pallof press', alternativas: [], grupo: 'core', series: '2', reps: '10–15', rir: null, nota: null },
  { nome: 'Abdominal na polia', alternativas: [], grupo: 'core', series: '2', reps: '10–15', rir: null, nota: null },
  { nome: 'Dead bug', alternativas: [], grupo: 'core', series: '2', reps: null, rir: null, nota: null },
 ],
};
export function treinoDoChip(chip: ChipCriar, dados: DivisoesJson): TreinoJson {
 if (chip === 'Core') return TREINO_CORE;
 const [divId, treinoId] = ORIGEM_CHIP[chip];
 const treino = dados.divisoes.find(d => d.id === divId)?.treinos.find(t => t.id === treinoId);
 if (!treino) throw new Error(`Sugestão sem treino: ${chip}`);
 return treino;
}
