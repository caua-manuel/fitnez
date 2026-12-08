import type { Exercise, Payload, Plan } from '../application/repository';
import { addDays, type DayIso } from './calendar';
import { exerciseSourceId } from './exerciseImages';
import { manualPrescription, manualRole, manualSchedule, maxExercises, type ExerciseCatalog, type ManualDay, type ManualDraft, type ManualExercise } from './manualPlan';
import { muscleGroupOf, type MuscleGroup } from './muscleGroups';
import { estimateMinutes, restFor, type Role } from './planEngine';
import { itemDoJson, rirPorExercicio, tipoDoTreino, treinoDaRotina, type TreinoJson } from './divisoes';
import { LIMITS } from './limits';
import { manualFeedback } from './manualFeedback';
import { FIXED_KINDS, type FixedActivity } from './onboardingAnswers';
import { SPORT_LABEL_DEFAULT } from './dayActivity';

// Regras puras das telas de treino do redesenho v2 (T1). Sem interface e sem acesso a dados.

// ---------- nome curto (pílulas da semana) ----------
const VOGAL = /[aeiouáéíóúâêôãõà]/i;
/** Primeira sílaba "fechada": consoantes iniciais + vogais + consoantes seguintes ("Superior" → "Sup", "Pernas" → "Pern", "Upper" → "Up"). */
function silaba(palavra: string): string {
 let i = 0;
 while (i < palavra.length && !VOGAL.test(palavra[i])) i++;
 while (i < palavra.length && VOGAL.test(palavra[i])) i++;
 let j = i;
 while (j < palavra.length && !VOGAL.test(palavra[j])) j++;
 let out = palavra.slice(0, j);
 // Consoante dobrada no fim conta uma vez ("Upp" → "Up").
 if (out.length >= 2 && out[out.length - 1].toLowerCase() === out[out.length - 2].toLowerCase()) out = out.slice(0, -1);
 return out || palavra;
}
const CONECTORES = new Set(['e', 'de', 'da', 'do', 'com', '+', '/', '·', '-']);
/**
 * Nome curto do treino, com no máximo 6 letras, para as pílulas da semana.
 * "Upper A" → "Up A"; "Full body B" → "FB B"; "Peito e braços" → "Peito"; "Pernas A" → "Pern A".
 */
export function nomeCurto(nome: string): string {
 const palavras = nome.trim().split(/\s+/).filter(Boolean);
 if (!palavras.length) return '–';
 const ultima = palavras[palavras.length - 1];
 const temLetra = palavras.length > 1 && /^([A-Z]|\d{1,2})$/.test(ultima);
 const base = temLetra ? palavras.slice(0, -1) : palavras;
 const sufixo = temLetra ? ` ${ultima}` : '';
 const cabe = 6 - (temLetra ? ultima.length + 1 : 0);
 const semConector = base.every(p => !CONECTORES.has(p.toLocaleLowerCase('pt-BR')));
 let curto: string;
 if (temLetra && base.length > 1 && semConector) curto = base.map(p => p[0].toUpperCase()).join('');
 else if (temLetra) curto = silaba(base[0]);
 else curto = base[0];
 if (curto.length > cabe) curto = curto.slice(0, Math.max(1, cabe));
 return `${curto}${sufixo}`;
}

// ---------- "quando foi feito" ----------
const DIA_PASSADO = ['segunda passada', 'terça passada', 'quarta passada', 'quinta passada', 'sexta passada', 'sábado passado', 'domingo passado'];
function diasEntre(a: DayIso, b: DayIso): number { return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000); }
/** "hoje", "ontem", "há 3 dias", "sexta passada", "há 2 semanas" ou "ainda não feito". */
export function quandoFoiFeito(ultimo: DayIso | null | undefined, hoje: DayIso): string {
 if (!ultimo) return 'ainda não feito';
 const d = diasEntre(ultimo, hoje);
 if (d <= 0) return 'hoje';
 if (d === 1) return 'ontem';
 if (d <= 4) return `há ${d} dias`;
 if (d <= 13) return DIA_PASSADO[diaDaSemana(ultimo)];
 return `há ${Math.floor(d / 7)} semanas`;
}

const NA_PROXIMA = ['na próxima segunda', 'na próxima terça', 'na próxima quarta', 'na próxima quinta', 'na próxima sexta', 'no próximo sábado', 'no próximo domingo'];
/**
 * T5.5: treino nunca feito cujos dias nesta semana caíram todos antes do primeiro dia do plano (começou na terça e o
 * treino é de segunda): "na próxima segunda" em vez de "ainda não feito". Fora desse caso, null.
 */
export function naProximaVez(diasDoTreino: readonly number[], hoje: DayIso, primeiroDia: DayIso): string | null {
 if (!diasDoTreino.length) return null;
 const segunda = addDays(hoje, -diaDaSemana(hoje));
 if (diasDoTreino.some(i => addDays(segunda, i) >= primeiroDia)) return null;
 return NA_PROXIMA[Math.min(...diasDoTreino)] ?? null;
}

// ---------- textos de prescrição ----------
/** "2 × 5–8", "1–2 × 12–15" ou "2 séries" quando não há repetições. */
export function pilulaPrescricao(series: number, reps: string, min?: number): string {
 const s = min !== undefined && min < series ? `${min}–${series}` : String(series);
 return reps.trim() ? `${s} × ${reps.trim()}` : `${s} ${series === 1 && min === undefined ? 'série' : 'séries'}`;
}
/** "4 × 6 a 8" do Detalhe. */
export function prescricaoDetalhe(series: number, reps: string, min?: number): string {
 const s = min !== undefined && min < series ? `${min}–${series}` : String(series);
 const r = reps.trim().replace(/(\d)\s*[–-]\s*(\d)/, '$1 a $2');
 return r ? `${s} × ${r}` : `${s} ${series === 1 && min === undefined ? 'série' : 'séries'}`;
}

/** Faixas de repetições da folha de ajuste; a atual entra na lista se não estiver nela. */
export const FAIXAS_REPS = ['3–5', '4–6', '5–8', '6–8', '6–10', '8–10', '8–12', '10–12', '10–15', '12–15', '12–20', '15–20', '15–25', '20–30'] as const;
export function faixasCom(atual: string): string[] {
 const lista: string[] = [...FAIXAS_REPS];
 const t = atual.trim();
 if (t && !lista.includes(t)) {
  const n = Number(/\d+/.exec(t)?.[0] ?? 0);
  const i = lista.findIndex(f => Number(/\d+/.exec(f)?.[0]) > n);
  lista.splice(i < 0 ? lista.length : i, 0, t);
 }
 return lista;
}
/** Próxima faixa (passo +1 ou −1); nas pontas fica igual. */
export function passoFaixa(atual: string, passo: 1 | -1): string {
 const lista = faixasCom(atual);
 const i = lista.indexOf(atual.trim());
 if (i < 0) return passo > 0 ? lista[0] : lista[lista.length - 1];
 return lista[Math.min(lista.length - 1, Math.max(0, i + passo))];
}
/** Opções de RIR da folha de ajuste. "" = do plano. */
export const OPCOES_RIR = ['0–1', '1', '1–2', '2', '2–3', '3'] as const;

// ---------- grupos ----------
export type GrupoVisivel = 'Peito' | 'Costas' | 'Ombros' | 'Braços' | 'Pernas' | 'Panturrilha' | 'Core';
export const GRUPOS_VISIVEIS: readonly GrupoVisivel[] = ['Peito', 'Costas', 'Ombros', 'Braços', 'Pernas', 'Panturrilha', 'Core'];
const VISIVEL: Record<MuscleGroup, GrupoVisivel> = {
 peito: 'Peito', costas: 'Costas', 'ombro-lateral': 'Ombros', 'ombro-posterior': 'Ombros', press: 'Ombros', biceps: 'Braços', triceps: 'Braços',
 quadriceps: 'Pernas', 'posterior-gluteos': 'Pernas', panturrilha: 'Panturrilha', core: 'Core',
};
export function grupoVisivel(g: MuscleGroup | null): GrupoVisivel | null { return g ? VISIVEL[g] : null; }
/** Filtros da Biblioteca. */
export const FILTROS_BIBLIOTECA = ['Todos', 'Peito', 'Costas', 'Ombros', 'Braços', 'Pernas', 'Core'] as const;
export type FiltroBiblioteca = (typeof FILTROS_BIBLIOTECA)[number];
export function passaFiltro(g: MuscleGroup | null, filtro: FiltroBiblioteca): boolean {
 if (filtro === 'Todos') return true;
 const v = grupoVisivel(g);
 return filtro === 'Pernas' ? v === 'Pernas' || v === 'Panturrilha' : v === filtro;
}
/** Rótulo curto do grupo na linha do Montar ("Peito", "Bíceps", "Ombros"). */
const ROTULO_LINHA: Record<MuscleGroup, string> = {
 peito: 'Peito', costas: 'Costas', 'ombro-lateral': 'Ombros', 'ombro-posterior': 'Ombro posterior', press: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps',
 quadriceps: 'Quadríceps', 'posterior-gluteos': 'Posterior', panturrilha: 'Panturrilha', core: 'Core',
};
export function rotuloGrupo(g: MuscleGroup | null): string { return g ? ROTULO_LINHA[g] : 'Exercício'; }

// ---------- rascunho (Montar, Criar, Biblioteca) ----------
export function catalogoDoRascunho(draft: ManualDraft, base: ExerciseCatalog): ExerciseCatalog { return { ...base, ...(draft.custom ?? {}) }; }

export interface LinhaMontar { key: number; sourceId: string; nome: string; grupo: MuscleGroup | null; series: number; seriesMin?: number; reps: string; rir?: string; alternativa?: string; nota?: string }
/** O que a linha do Montar mostra (prescrição calculada pela regra do plano manual). */
export function linhaDoItem(draft: ManualDraft, item: ManualExercise, catalog: ExerciseCatalog): LinhaMontar {
 const ex = manualPrescription(draft, item, catalog);
 return {
  key: item.key, sourceId: item.sourceId, nome: ex.n, grupo: muscleGroupOf(item.sourceId, catalog[item.sourceId]),
  series: ex.s[0] ?? 0, ...(item.setsMin !== undefined ? { seriesMin: item.setsMin } : {}), reps: ex.r[0] ?? '',
  ...(item.rir ? { rir: item.rir } : {}), ...(item.altNames?.[0] ? { alternativa: item.altNames[0].toLocaleLowerCase('pt-BR') } : {}),
  ...(item.note ? { nota: item.note } : {}),
 };
}

/** "9 exercícios · 16 séries · cerca de 55 min" (tempo pela regra que já existe, estimateMinutes). */
export function resumoDoDia(draft: ManualDraft, dia: number, catalog: ExerciseCatalog): { exercicios: number; series: number; minutos: number } {
 const day = draft.days[dia];
 if (!day) return { exercicios: 0, series: 0, minutos: 0 };
 const items = day.exercises.filter(i => Object.hasOwn(catalog, i.sourceId));
 const prescriptions = items.map(i => manualPrescription(draft, i, catalog));
 const roles: Record<string, Role> = {};
 const ids = items.map((item, idx) => { const id = `${idx}-${item.sourceId}`; roles[id] = manualRole(item.sourceId, catalog[item.sourceId]); return id; });
 const cat: ExerciseCatalog = Object.fromEntries(items.map((item, idx) => [ids[idx], catalog[item.sourceId]]));
 const minutos = items.length ? estimateMinutes(ids, {}, roles, cat, draft.experience, draft.duration, draft.place, 'normal', prescriptions) : 0;
 return { exercicios: items.length, series: prescriptions.reduce((n, p) => n + (p.s[0] ?? 0), 0), minutos };
}

function trocaDia(draft: ManualDraft, dia: number, fn: (d: ManualDay) => ManualDay): ManualDraft {
 if (!draft.days[dia]) return draft;
 return { ...draft, days: draft.days.map((d, i) => i === dia ? fn(d) : d) };
}
function trocaItem(draft: ManualDraft, dia: number, key: number, fn: (i: ManualExercise) => ManualExercise): ManualDraft {
 return trocaDia(draft, dia, d => ({ ...d, exercises: d.exercises.map(i => i.key === key ? fn(i) : i) }));
}

export function renomearTreino(draft: ManualDraft, dia: number, nome: string): ManualDraft { return trocaDia(draft, dia, d => ({ ...d, name: nome.slice(0, 24) })); }

/** Séries, repetições e RIR de um exercício (as séries valem para os 3 blocos; "" no RIR = o do plano). */
export function ajustarPrescricao(draft: ManualDraft, dia: number, key: number, catalog: ExerciseCatalog, ajuste: { series: number; reps: string; rir: string }): ManualDraft {
 const series = Math.min(12, Math.max(1, Math.round(ajuste.series)));
 const reps = ajuste.reps.trim();
 return trocaItem(draft, dia, key, item => {
  const atual = manualPrescription(draft, item, catalog);
  const { rir: _r, setsMin, ...resto } = item;
  return {
   ...resto, prescription: { sets: atual.s.map(() => series), reps: atual.r.map(() => reps) },
   ...(setsMin !== undefined && setsMin < series ? { setsMin } : {}),
   ...(ajuste.rir ? { rir: ajuste.rir } : {}),
  };
 });
}

export function removerItem(draft: ManualDraft, dia: number, key: number): ManualDraft { return trocaDia(draft, dia, d => ({ ...d, exercises: d.exercises.filter(i => i.key !== key) })); }

/** Move o exercício para a posição `para` (arrastar ou "Mover para cima/baixo"). */
export function moverItem(draft: ManualDraft, dia: number, de: number, para: number): ManualDraft {
 return trocaDia(draft, dia, d => {
  if (de === para || !d.exercises[de] || para < 0 || para >= d.exercises.length) return d;
  const list = [...d.exercises];
  const [item] = list.splice(de, 1);
  list.splice(para, 0, item);
  return { ...d, exercises: list };
 });
}

/** Troca de vez: o novo exercício mantém séries, repetições e RIR; o antigo vira a primeira alternativa. */
export function trocarItem(draft: ManualDraft, dia: number, key: number, novo: string, catalog: ExerciseCatalog): ManualDraft {
 if (!Object.hasOwn(catalog, novo)) return draft;
 return trocaItem(draft, dia, key, item => {
  if (item.sourceId === novo) return item;
  const atual = manualPrescription(draft, item, catalog);
  const pares = (item.alt ?? []).map((a, i) => [a, item.altNames?.[i] ?? catalog[a]?.n ?? ''] as const).filter(([a]) => a !== novo);
  const antigo = [item.sourceId, item.name ?? catalog[item.sourceId]?.n ?? ''] as const;
  const lista = [antigo, ...pares];
  return {
   key: item.key, sourceId: novo, prescription: { sets: [...atual.s], reps: [...atual.r] },
   ...(item.setsMin !== undefined ? { setsMin: item.setsMin } : {}), ...(item.rir ? { rir: item.rir } : {}), ...(item.semRir ? { semRir: true as const } : {}),
   alt: lista.map(([a]) => a), altNames: lista.map(([, n]) => n),
  };
 });
}

/** Adiciona vários exercícios de uma vez (Biblioteca), respeitando o teto do rascunho. */
export function adicionarItens(draft: ManualDraft, dia: number, ids: readonly string[], catalog: ExerciseCatalog): ManualDraft {
 let next = draft;
 for (const id of ids) {
  const day = next.days[dia];
  if (!day || day.exercises.length >= maxExercises(next) || !Object.hasOwn(catalog, id)) break;
  const key = next.nextExercise;
  next = trocaDia(next, dia, d => ({ ...d, exercises: [...d.exercises, { key, sourceId: id }] }));
  next = { ...next, nextExercise: key + 1 };
 }
 return next;
}

/** Exercício criado pela pessoa: entra em `custom` com id próprio; sem foto, a interface mostra a inicial. */
export function criarExercicio(draft: ManualDraft, nome: string, grupo: MuscleGroup): { draft: ManualDraft; id: string } {
 const n = nome.trim().slice(0, 120);
 const custom = { ...(draft.custom ?? {}) };
 let k = Object.keys(custom).length + 1, id = `proprio-${k}`;
 while (Object.hasOwn(custom, id)) id = `proprio-${++k}`;
 custom[id] = { n, g: grupo, m: 'kg', s: [3, 3, 3], r: ['8–12', '8–12', '8–12'] };
 return { draft: { ...draft, custom }, id };
}

// ---------- Criar minha divisão ----------
export const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function letraDoTreino(i: number): string { return i < LETRAS.length ? LETRAS[i] : String(i + 1); }

/** Começo do "Criar minha divisão": 3 treinos em branco, sem limite próprio. */
export function rascunhoProprio(perfil: Pick<ManualDraft, 'experience' | 'duration' | 'place'>): ManualDraft {
 return { ...perfil, free: true, origin: 'propria', title: 'Minha divisão', nextExercise: 1, week: Array(7).fill(null),
  days: ['Treino A', 'Treino B', 'Treino C'].map(name => ({ name, type: 'outro' as const, exercises: [] })) };
}

/** Nome livre dentro do rascunho ("Treino D", "Upper A (2)"). */
function nomeLivre(draft: ManualDraft, base: string): string {
 const usados = new Set(draft.days.map(d => d.name.trim().toLocaleLowerCase('pt-BR')));
 if (!usados.has(base.toLocaleLowerCase('pt-BR'))) return base;
 for (let n = 2; ; n++) { const nome = `${base} (${n})`; if (!usados.has(nome.toLocaleLowerCase('pt-BR'))) return nome; }
}
const tetoTreinos = (draft: ManualDraft) => draft.free ? LIMITS.sessions : 6;

export function novoTreinoEmBranco(draft: ManualDraft): ManualDraft {
 if (draft.days.length >= tetoTreinos(draft)) return draft;
 return { ...draft, days: [...draft.days, { name: nomeLivre(draft, `Treino ${letraDoTreino(draft.days.length)}`), type: 'outro', exercises: [] }] };
}

/** Acrescenta um treino já preenchido (chip "+ Upper", "+ Core"...). */
export function adicionarTreinoPronto(draft: ManualDraft, treino: TreinoJson): ManualDraft {
 if (draft.days.length >= tetoTreinos(draft)) return draft;
 let key = draft.nextExercise;
 // T5.4: o chip Core e os treinos com RIR por exercício marcam os exercícios sem RIR (não recebem o RIR da semana).
 const porExercicio = treino.id === 'core' || rirPorExercicio([treino]);
 const exercises = treino.ex.map(ex => itemDoJson(ex, key++, porExercicio));
 return { ...draft, nextExercise: key, days: [...draft.days, { name: nomeLivre(draft, treino.nome), type: tipoDoTreino(treino.nome), ...(treino.foco ? { focus: treino.foco } : {}), exercises }] };
}

export function removerTreino(draft: ManualDraft, dia: number): ManualDraft {
 if (!draft.days[dia]) return draft;
 const week = draft.week?.map(i => i === null || i === dia ? null : i > dia ? i - 1 : i);
 return { ...draft, days: draft.days.filter((_, i) => i !== dia), ...(week ? { week } : {}) };
}

export function moverTreino(draft: ManualDraft, de: number, para: number): ManualDraft {
 if (de === para || !draft.days[de] || para < 0 || para >= draft.days.length) return draft;
 const order = draft.days.map((_, i) => i);
 const [x] = order.splice(de, 1);
 order.splice(para, 0, x);
 const novoIndice = new Map(order.map((antigo, novo) => [antigo, novo]));
 return { ...draft, days: order.map(i => draft.days[i]), ...(draft.week ? { week: draft.week.map(i => i === null ? null : novoIndice.get(i) ?? null) } : {}) };
}

export function duplicarTreino(draft: ManualDraft, dia: number): ManualDraft {
 const day = draft.days[dia];
 if (!day || draft.days.length >= tetoTreinos(draft)) return draft;
 let key = draft.nextExercise;
 const copia: ManualDay = { ...structuredClone(day), name: nomeLivre(draft, `${day.name} (cópia)`), exercises: day.exercises.map(i => ({ ...structuredClone(i), key: key++ })) };
 return { ...draft, nextExercise: key, days: [...draft.days.slice(0, dia + 1), copia, ...draft.days.slice(dia + 1)],
  ...(draft.week ? { week: draft.week.map(i => i !== null && i > dia ? i + 1 : i) } : {}) };
}

// ---------- Semana ----------
/** Semana inicial: a sugerida pela divisão ou, numa divisão criada, o distribuidor que já existe (manualSchedule). */
export function semanaSugerida(draft: ManualDraft): (number | null)[] {
 if (draft.week?.some(i => i !== null)) return [...draft.week];
 if (!draft.days.length) return Array(7).fill(null);
 const sched = manualSchedule({ ...draft, week: undefined, days: draft.days.slice(0, 6) }, draft.days.slice(0, 6).map((_, i) => String(i)));
 return sched.map(d => d.k === 'gym' && typeof d.s === 'string' ? Number(d.s) : null);
}

/**
 * Nome da atividade fixa de cada dia (índice 0 = segunda), pela mesma regra da rotina do primeiro acesso:
 * luta → "Jiu-jitsu", corrida → "Corrida", esporte → o nome dado ou "Esporte"; dia repetido fica com a primeira.
 */
export function atividadesDaSemana(atividades: readonly FixedActivity[]): (string | null)[] {
 const dias: (string | null)[] = Array(7).fill(null);
 for (const kind of FIXED_KINDS) {
  const a = atividades.find(x => x.kind === kind);
  if (!a) continue;
  for (const d of a.days) if (d >= 0 && d < 7 && !dias[d]) dias[d] = kind === 'luta' ? 'Jiu-jitsu' : kind === 'corrida' ? 'Corrida' : a.label?.trim() || SPORT_LABEL_DEFAULT;
 }
 return dias;
}

export function trocarDia(draft: ManualDraft, dia: number, treino: number | null): ManualDraft {
 const week = [...(draft.week ?? Array(7).fill(null))];
 week[dia] = treino !== null && draft.days[treino] ? treino : null;
 return { ...draft, week };
}

/** Quantas vezes cada grupo visível (fora core e panturrilha) treina na semana. */
function frequencias(draft: ManualDraft, catalog: ExerciseCatalog): Map<GrupoVisivel, number> {
 const freq = new Map<GrupoVisivel, number>();
 for (const i of draft.week ?? []) {
  if (i === null || !draft.days[i]) continue;
  const grupos = new Set<GrupoVisivel>();
  for (const item of draft.days[i].exercises) {
   const g = grupoVisivel(Object.hasOwn(catalog, item.sourceId) ? muscleGroupOf(item.sourceId, catalog[item.sourceId]) : null);
   if (g && g !== 'Core' && g !== 'Panturrilha') grupos.add(g);
  }
  for (const g of grupos) freq.set(g, (freq.get(g) ?? 0) + 1);
 }
 return freq;
}

/** Nota da Semana, calculada: "4 treinos na semana: cada parte do corpo treina 2 vezes. Os dias livres ficam para o esporte e o descanso." */
export function notaDaSemana(draft: ManualDraft, catalog: ExerciseCatalog, temAtividade: boolean): string {
 const dias = diasDeTreino(draft);
 if (!dias) return 'Escolha ao menos um dia de treino.';
 const vezes = [...frequencias(draft, catalog).values()];
 const vez = (n: number) => `${n} ${n === 1 ? 'vez' : 'vezes'}`;
 const min = Math.min(...vezes), max = Math.max(...vezes);
 const partes = !vezes.length ? ' escolha os exercícios de cada treino.' : min === max ? ` cada parte do corpo treina ${vez(min)}.` : ` cada parte do corpo treina de ${min} a ${vez(max)}.`;
 const fim = dias < 7 ? ` Os dias livres ficam para ${temAtividade ? 'o esporte e o descanso' : 'o descanso'}.` : '';
 return `${dias} ${dias === 1 ? 'treino' : 'treinos'} na semana:${partes}${fim}`;
}

// ---------- Revisão ----------
/** Séries por semana por grupo visível, contando o número menor de "1–2" e cada vez que o treino aparece na semana. */
export function seriesPorSemana(draft: ManualDraft, catalog: ExerciseCatalog): { grupo: GrupoVisivel; series: number }[] {
 const soma = new Map<GrupoVisivel, number>();
 for (const i of draft.week ?? []) {
  if (i === null || !draft.days[i]) continue;
  for (const item of draft.days[i].exercises) {
   if (!Object.hasOwn(catalog, item.sourceId)) continue;
   const g = grupoVisivel(muscleGroupOf(item.sourceId, catalog[item.sourceId]));
   if (!g) continue;
   const s = item.setsMin ?? manualPrescription(draft, item, catalog).s[0] ?? 0;
   soma.set(g, (soma.get(g) ?? 0) + s);
  }
 }
 return GRUPOS_VISIVEIS.filter(g => (soma.get(g) ?? 0) > 0).map(g => ({ grupo: g, series: soma.get(g)! }));
}

export function diasDeTreino(draft: ManualDraft): number { return (draft.week ?? []).filter(i => i !== null).length; }
export function totalItens(draft: ManualDraft): number { return draft.days.reduce((n, d) => n + d.exercises.length, 0); }

// ---------- aba Treino e Detalhe (plano salvo) ----------
/** Último dia em que o treino foi feito (concluído ou em parte). */
export function ultimoFeito(days: Record<DayIso, Payload>, sessionId: string, ate?: DayIso): DayIso | null {
 const lista = Object.keys(days).filter(d => !ate || d <= ate).sort().reverse();
 for (const d of lista) {
  const rec = days[d] as { workouts?: Record<string, { status?: string }>; workout?: { sessionId?: string; status?: string } };
  const w = rec.workouts?.[sessionId] ?? (rec.workout?.sessionId === sessionId ? rec.workout : undefined);
  if (w && (w.status === 'done' || w.status === 'partial')) return d;
 }
 return null;
}

/** Minutos do treino salvo: o texto guardado ("50 min", "70 a 80 min" → o maior) ou a estimativa pela regra que já existe. */
export function minutosDoTreino(plan: Plan, sessionId: string): number | null {
 const s = plan.sess[sessionId];
 if (!s) return null;
 const n = /(\d+)\s*(?:a\s*(\d+))?\s*min/.exec(s.min ?? '');
 if (n) return Number(n[2] ?? n[1]);
 const ids = s.ex.filter(id => plan.ex[id]);
 if (!ids.length) return 0;
 const roles: Record<string, Role> = Object.fromEntries(ids.map(id => [id, manualRole(id, plan.ex[id])]));
 return estimateMinutes(ids, {}, roles, plan.ex, 'intermediario', 'medio', 'academia', 'normal', ids.map(id => plan.ex[id]));
}

/** Treino da rotina salva num dia (segunda = 0), ou null. Lê da fonte única (divisoes.ts, T5.2). */
export function sessaoDoDia(sched: readonly Payload[], dia: number): string | null { return treinoDaRotina(sched, dia); }

// ---------- Editar treino salvo ----------
export interface ItemEdicao { key: number; id: string | null; sourceId: string; ex: Exercise }
/** Rascunho do Editar a partir do treino salvo. */
export function edicaoDoTreino(plan: Plan, sessionId: string): { nome: string; itens: ItemEdicao[] } | null {
 const s = plan.sess[sessionId];
 if (!s) return null;
 return { nome: s.name, itens: s.ex.filter(id => plan.ex[id]).map((id, i) => ({ key: i + 1, id, sourceId: exerciseSourceId(id), ex: structuredClone(plan.ex[id]) })) };
}

/** Grava o Editar no plano: nome, ordem, prescrições, trocas e exercícios novos. O histórico não muda. */
export function salvarEdicao(plan: Plan, sessionId: string | null, edicao: { nome: string; itens: readonly ItemEdicao[] }): { plan: Plan; id: string } {
 const next = structuredClone(plan);
 const taken = new Set(Object.keys(next.ex));
 let n = 0;
 const novoId = (source: string) => {
  const suffix = /^[a-z0-9_][a-z0-9_-]{0,19}$/.test(source) ? `-${source}` : '';
  let id: string;
  do { id = `manual-ex-${++n}${suffix}`; } while (taken.has(id));
  taken.add(id);
  return id;
 };
 const ids = edicao.itens.map(item => {
  if (item.id && Object.hasOwn(next.ex, item.id) && exerciseSourceId(item.id) === item.sourceId) { next.ex[item.id] = item.ex; return item.id; }
  const id = novoId(item.sourceId);
  next.ex[id] = item.ex;
  return id;
 });
 const nome = edicao.nome.trim().slice(0, 120) || 'Treino';
 let id = sessionId;
 if (!id || !next.sess[id]) {
  let k = 1;
  do { id = `treino-${k++}`; } while (next.sess[id]);
  next.order = [...next.order, id];
  next.sess[id] = { name: nome, ex: ids };
 } else next.sess[id] = { ...next.sess[id], name: nome, ex: ids };
 return { plan: next, id };
}

/** Prescrição de um exercício novo no Editar (regra do plano manual com o perfil guardado). */
export function prescricaoNova(sourceId: string, base: Exercise, perfil: Pick<ManualDraft, 'experience' | 'duration' | 'place'>): Exercise {
 const draft: ManualDraft = { ...perfil, days: [], nextExercise: 1 };
 const ex = manualPrescription(draft, { key: 0, sourceId }, { [sourceId]: base });
 ex.rest = ex.rest ?? restFor(sourceId, base, manualRole(sourceId, base), perfil.experience, perfil.duration);
 return ex;
}

/** Dia da semana (segunda = 0). */
export function diaDaSemana(dia: DayIso): number { return (new Date(`${dia}T12:00:00Z`).getUTCDay() + 6) % 7; }
export const somaDias = (d: DayIso, n: number): DayIso => addDays(d, n);

// ---------- textos curtos das telas ----------
export const DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;
export const DIAS_LONGOS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'] as const;
export const LETRA_DIA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;

/**
 * Sigla do treino nos quadrados da semana sugerida: "Upper A" → "UA", "Full body B" → "FB", "Peito e braços" → "PB",
 * "Push" → "Pus". Com letra no fim, a primeira letra + a letra ("Tronco A" → "TA").
 */
export function siglaTreino(nome: string): string {
 const palavras = nome.replace(/·.*$/, '').split(/\s+/).filter(p => p && !CONECTORES.has(p.toLowerCase()));
 if (!palavras.length) return '?';
 const ultima = palavras[palavras.length - 1];
 if (palavras.length > 1 && /^[A-Z0-9]$/.test(ultima)) return (palavras[0][0] + ultima).toUpperCase();
 if (palavras.length > 1) return (palavras[0][0] + palavras[1][0]).toUpperCase();
 return palavras[0].slice(0, 3).replace(/^./, c => c.toUpperCase());
}

/** Na Prévia, o exercício citado na nota da divisão ganha um "*" ("Step-up baixo *"). */
export function citadoNaNota(nomeExercicio: string, notaDivisao: string | undefined): boolean {
 if (!notaDivisao) return false;
 const primeira = nomeExercicio.split(/\s+/)[0];
 return primeira.length >= 4 && notaDivisao.toLowerCase().startsWith(primeira.toLowerCase());
}

/** Primeiro dia da semana em que o treino entra ("Seg"); fora da semana, "Sem dia". */
export function diaDoTreino(week: readonly (number | null)[] | undefined, treino: number): string {
 const i = (week ?? []).indexOf(treino);
 return i >= 0 ? DIAS_CURTOS[i] : 'Sem dia';
}

/** Ordem da Biblioteca: os que já estão no treino primeiro, depois o catálogo na ordem em que ele vem. */
export function ordemBiblioteca(ids: readonly string[], noTreino: ReadonlySet<string>): string[] {
 return [...ids.filter(id => noTreino.has(id)), ...ids.filter(id => !noTreino.has(id))];
}

/**
 * Nota da Revisão. Divisão pronta com "Foco em X e Y" no resumo: confere, pelas séries da semana, se X e Y passam do grupo
 * de tronco com menos séries ("Ombros e braços têm mais séries que peito. Combina com o foco desta divisão.").
 * Divisão criada pela pessoa: o primeiro aviso do retorno do plano manual (manualFeedback), se houver.
 */
export function notaDaRevisao(draft: ManualDraft, catalog: ExerciseCatalog, resumo?: string): string | null {
 if (draft.free) return manualFeedback(draft, catalog).warnings[0]?.text ?? null;
 const foco = /Foco em ([^.]+)\./i.exec(resumo ?? '')?.[1];
 if (!foco) return null;
 const nomes = foco.split(/,\s*|\s+e\s+/).map(s => s.trim().toLocaleLowerCase('pt-BR'));
 const grupos = GRUPOS_VISIVEIS.filter(g => nomes.includes(g.toLocaleLowerCase('pt-BR')));
 if (!grupos.length) return null;
 const series = new Map(seriesPorSemana(draft, catalog).map(r => [r.grupo, r.series]));
 const tronco = (['Peito', 'Costas', 'Ombros', 'Braços'] as const).filter(g => !grupos.includes(g) && series.has(g));
 if (!tronco.length) return null;
 const menor = tronco.reduce((a, b) => (series.get(b)! < series.get(a)! ? b : a));
 if (!grupos.every(g => (series.get(g) ?? 0) > series.get(menor)!)) return null;
 const lista = grupos.map((g, i) => (i ? g.toLocaleLowerCase('pt-BR') : g));
 const texto = lista.length > 1 ? `${lista.slice(0, -1).join(', ')} e ${lista[lista.length - 1]}` : lista[0];
 return `${texto} ${grupos.length > 1 ? 'têm' : 'tem'} mais séries que ${menor.toLocaleLowerCase('pt-BR')}. Combina com o foco desta divisão.`;
}
