import type { Exercise, Payload } from '../application/repository';
import { activityFor, anyDayTypeOf, type AnyDayType } from './dayActivity';
import { DIAS_SEMANA, exercicioDoCatalogo, rascunhoDaDivisao, recomendarDivisao, semanaNaOrdem, tipoDoTreino, type DivisaoJson } from './divisoes';
import { exerciseSourceId } from './exerciseImages';
import type { ManualDraft } from './manualPlan';
import { distributeTrainingWeek, fixedWeek, isMinor, isOlder, planBlockedReason, safetyFlagsOf } from './onboarding';
import type { OnboardingAnswers } from './onboarding';
import { PAIN_AVOID } from './painRules';
import { swapOptions } from './swap';

// Primeiro acesso v2 (T3, ADR 023): qual plano sai do Plano pronto e como a divisão do dono entra na semana.
// Nada aqui muda número de treino ou de dieta: séries, repetições e RIR vêm do JSON das divisões (T1) ou do motor de hoje.

/** Aparelhos que a pessoa pode evitar na academia (Q4). Fica só em memória, como as dores. */
export type Aparelho = 'barra_fixa' | 'leg_press' | 'polia' | 'smith';
export const APARELHOS: readonly [Aparelho, string][] = [['barra_fixa', 'Barra fixa'], ['leg_press', 'Leg press'], ['polia', 'Polia'], ['smith', 'Smith']];
/** Exercícios (id de origem no catálogo) que usam cada aparelho. */
export const USA_APARELHO: Readonly<Record<Aparelho, readonly string[]>> = {
 barra_fixa: ['barra', 'barra_pronada'],
 leg_press: ['leg'],
 polia: ['lat_b', 'tri_frances_cabo', 'tri_a', 'crossover', 'rosca_cabo', 'face', 'puxada', 'puxada_neutra', 'puxada_supinada', 'remada_b', 'tri_barra_v', 'abdominal_polia', 'pallof'],
 smith: ['agach_guiado'],
};

export type CaminhoDoPlano = 'divisao' | 'motor';
/**
 * Academia, nenhuma marcação de segurança, 14 a 59 anos e plano não bloqueado: a divisão recomendada (T1).
 * Todos os outros casos (casa, qualquer marcação, menos de 18 pela idade, 60 anos ou mais): o motor de plano de hoje.
 */
export function caminhoDoPlano(a: OnboardingAnswers): CaminhoDoPlano {
 const semMarcacao = a.safety.length > 0 && a.safety.every(s => s === 'nenhum') && safetyFlagsOf(a).length === 0;
 if (a.place !== 'academia' || !semMarcacao || planBlockedReason(a) || isMinor(a) || isOlder(a)) return 'motor';
 return recomendarDivisao(a) ? 'divisao' : 'motor';
}

/**
 * Semana da divisão com as atividades fixas: os treinos seguem a ordem da semana do JSON (repetida quando a pessoa
 * pediu mais dias) e entram nos dias livres pelo mesmo distribuidor do motor (pernas longe da véspera das atividades).
 * Devolve o índice do treino em cada dia (segunda = 0) e a rotina com as atividades.
 */
export function semanaComAtividades(div: DivisaoJson, a: Pick<OnboardingAnswers, 'daysPerWeek' | 'activities'>): { week: (number | null)[]; sched: Payload[] } {
 const ordem = DIAS_SEMANA.map(d => div.semana[d]).filter((id): id is string => !!id).map(id => div.treinos.findIndex(t => t.id === id)).filter(i => i >= 0);
 const obrigatorios = div.treinos.map((t, i) => (t.opcional ? -1 : i)).filter(i => i >= 0);
 const seq = Array.from({ length: a.daysPerWeek }, (_, i) => (i < ordem.length ? ordem[i] : obrigatorios[i % obrigatorios.length]));
 const ids = seq.map(String);
 const tipo = (id: string) => tipoDoTreino(div.treinos[Number(id)].nome);
 const fixos = fixedWeek(a);
 const { sched } = distributeTrainingWeek(fixos, ids, id => tipo(id) === 'pernas', id => tipo(id) === 'pernas' || tipo(id) === 'inteiro');
 // A troca de dias pode deixar o B antes do A: dentro de cada tipo (pernas ou não), os treinos seguem a ordem do JSON.
 const week = sched.map(d => (d.k === 'gym' ? Number(d.s) : null));
 for (const pernas of [true, false]) {
  const dias = week.map((t, d) => (t !== null && (tipo(String(t)) === 'pernas') === pernas ? d : -1)).filter(d => d >= 0);
  const ordemTipo = seq.filter(t => (tipo(String(t)) === 'pernas') === pernas);
  dias.forEach((d, i) => { week[d] = ordemTipo[i]; });
 }
 // T5.2: a semana começa pelo treino A da divisão (Upper A antes de Lower A), com as mesmas regras de pernas.
 const t = (i: number) => tipo(String(i));
 const naOrdem = semanaNaOrdem(week, seq, fixos.map(x => x !== null), i => t(i) === 'pernas', i => t(i) === 'pernas' || t(i) === 'inteiro');
 const rotina: Payload[] = fixos.map((x, d) => (x ? { ...x } : naOrdem[d] !== null ? { k: 'gym', s: String(naOrdem[d]) } : { k: 'rest' }));
 return { week: naOrdem, sched: rotina };
}

/** Ids de origem que o plano deve evitar: aparelhos marcados em Q4 e regiões com dor em Q7 (mesma lista do motor). */
export function idsEvitados(aparelhos: readonly Aparelho[], a: Pick<OnboardingAnswers, 'pains'>): Set<string> {
 return new Set([...aparelhos.flatMap(x => USA_APARELHO[x]), ...(a.pains ?? []).flatMap(r => PAIN_AVOID[r])]);
}

export const semTrocaTexto = (nome: string) => `Não achei troca para ${nome}.`;

/**
 * Troca cada exercício evitado pela primeira alternativa possível: primeiro as alternativas do JSON, depois as trocas
 * que o app já conhece (swap.ts). A prescrição fica a mesma. Sem alternativa, o exercício fica e entra em `semTroca`.
 */
export function trocarEvitados(draft: ManualDraft, evitar: ReadonlySet<string>): { draft: ManualDraft; semTroca: string[] } {
 if (!evitar.size) return { draft, semTroca: [] };
 const custom: Record<string, Exercise> = { ...(draft.custom ?? {}) };
 const semTroca: string[] = [];
 const bloqueado = (id: string) => evitar.has(exerciseSourceId(id));
 const days = draft.days.map(day => {
  const presentes = day.exercises.map(e => e.sourceId);
  return {
   ...day, exercises: day.exercises.map(item => {
    if (!bloqueado(item.sourceId)) return item;
    const nome = item.name ?? exercicioDoCatalogo(item.sourceId)?.n ?? item.sourceId;
    const doJson = (item.alt ?? []).map((id, i) => ({ id, nome: item.altNames?.[i] ?? exercicioDoCatalogo(id)?.n ?? id }));
    const conhecidas = swapOptions(item.sourceId, 'academia', draft.experience, presentes).map(id => ({ id, nome: exercicioDoCatalogo(id)?.n ?? '' }));
    const troca = [...doJson, ...conhecidas].find(c => !bloqueado(c.id) && c.nome && exercicioDoCatalogo(c.id) && !presentes.includes(c.id));
    if (!troca) { semTroca.push(nome); return item; }
    presentes.push(troca.id);
    if (!doJson.some(c => c.id === troca.id)) custom[troca.id] = exercicioDoCatalogo(troca.id)!;
    const resto = doJson.filter(c => c.id !== troca.id && !bloqueado(c.id));
    const { alt: _a, altNames: _n, ...base } = item;
    return { ...base, sourceId: troca.id, name: troca.nome, ...(resto.length ? { alt: resto.map(c => c.id), altNames: resto.map(c => c.nome) } : {}) };
   }),
  };
 });
 return { draft: { ...draft, days, ...(Object.keys(custom).length ? { custom } : {}) }, semTroca: [...new Set(semTroca)] };
}

/** Rascunho do Plano pronto pelo caminho da divisão: a divisão do JSON, a semana com as atividades e as trocas. */
export function rascunhoDoPrimeiroAcesso(div: DivisaoJson, a: OnboardingAnswers, aparelhos: readonly Aparelho[]): { draft: ManualDraft; sched: Payload[]; semTroca: string[] } {
 const base = rascunhoDaDivisao(div, { experience: a.experience, duration: a.duration, place: a.place });
 const { week, sched } = semanaComAtividades(div, a);
 const { draft, semTroca } = trocarEvitados({ ...base, week }, idsEvitados(aparelhos, a));
 return { draft, sched, semTroca };
}

/** "Jiu-jitsu e vôlei entram na semana e contam para a ofensiva." (nota do cartão da divisão). */
export function notaDasAtividades(nomes: readonly string[]): string | null {
 const n = [...new Set(nomes.filter(Boolean))];
 if (!n.length) return null;
 const lista = n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`;
 const texto = lista.charAt(0).toUpperCase() + lista.slice(1);
 return `${texto} ${n.length === 1 ? 'entra' : 'entram'} na semana e ${n.length === 1 ? 'conta' : 'contam'} para a ofensiva.`;
}

/** Linha do cartão de calorias do Plano pronto quando a meta muda conforme o tipo de dia (T5.1, resposta 3 do dono). */
export const VARIA_POR_DIA = 'Varia por dia: veja em Metas';

/**
 * Número "Calorias por dia" do Plano pronto (T5.1, resposta 3 do dono): um número só, nunca faixa. É a meta do dia de
 * academia, a mesma que o Início e a Dieta mostram num dia de academia (`dayTargetFor`). `variaPorDia`: algum dia da
 * semana que vai ser gravada (perna, atividade, descanso) tem outra meta; o cartão diz "Varia por dia: veja em Metas".
 * Nenhuma meta muda: é só o número que o cartão escolhe mostrar.
 */
export function caloriasDoPlano(dias: Readonly<Partial<Record<AnyDayType, { kcal: number }>>>, sched: readonly Payload[], nomeDoTreino: (id: string) => string | undefined): { kcal: number; variaPorDia: boolean } {
 const kcal = (t: AnyDayType) => (t === 'esporte' ? dias.esporte ?? dias.volei : dias[t])?.kcal ?? 0;
 const semana = new Set([kcal('academia')]);
 for (let d = 0; d < 7; d++) {
  const act = activityFor({ sched: sched as Payload[], weekday: d });
  semana.add(kcal(anyDayTypeOf(act, act.kind === 'gym' ? nomeDoTreino(act.sessionId) : undefined)));
 }
 return { kcal: kcal('academia'), variaPorDia: semana.size > 1 };
}
