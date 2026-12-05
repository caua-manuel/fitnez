import { useEffect, useState, useSyncExternalStore } from 'react';
import { storageKey } from '../../../app/mode';
import type { Exercise, StateV3 } from '../../../application/repository';
import { catalogoDivisoes, type DivisoesJson } from '../../../domain/divisoes';
import type { ExerciseCatalog, ManualDraft } from '../../../domain/manualPlan';
import { answersFromStored, defaultAnswers, type OnboardingAnswers } from '../../../domain/onboarding';
import type { ItemEdicao } from '../../../domain/treinoV2';

// Estado das telas de montagem (T1). O rascunho fica na sessão do navegador: cada passo é uma rota, então
// "voltar" e recarregar não perdem o que a pessoa montou. Nada disso vai para o banco até "Salvar plano".

type Ouvinte = () => void;
const ouvintes = new Set<Ouvinte>();
const memoria = new Map<string, string | null>();
const avisar = () => ouvintes.forEach(f => f());

function ler(chave: string): string | null {
 if (memoria.has(chave)) return memoria.get(chave)!;
 let v: string | null = null;
 try { v = sessionStorage.getItem(chave); } catch { /* sem sessionStorage: fica só na memória */ }
 memoria.set(chave, v);
 return v;
}
function gravar(chave: string, valor: unknown) {
 const texto = valor === null ? null : JSON.stringify(valor);
 memoria.set(chave, texto);
 try { if (texto === null) sessionStorage.removeItem(chave); else sessionStorage.setItem(chave, texto); } catch { /* idem */ }
 avisar();
}
const assinar = (f: Ouvinte) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
const cacheJson = new Map<string, unknown>();
function usarChave<T>(chave: string): [T | null, (v: T | null) => void] {
 const texto = useSyncExternalStore(assinar, () => ler(chave), () => null);
 let valor: T | null = null;
 if (texto) {
  if (!cacheJson.has(texto)) { try { cacheJson.set(texto, JSON.parse(texto)); } catch { cacheJson.set(texto, null); } }
  valor = cacheJson.get(texto) as T | null;
 }
 return [valor, v => gravar(chave, v)];
}

export const CHAVE_RASCUNHO = storageKey('v2-rascunho');
export const chaveEdicao = (id: string | null) => storageKey(`v2-editar:${id ?? '_'}`);

export function useRascunho() { return usarChave<ManualDraft>(CHAVE_RASCUNHO); }
export function definirRascunho(d: ManualDraft | null) { gravar(CHAVE_RASCUNHO, d); }

export interface Edicao { nome: string; itens: ItemEdicao[]; custom?: Record<string, Exercise> }
export function useEdicao(id: string | null) { return usarChave<Edicao>(chaveEdicao(id)); }
export function limparEdicao(id: string | null) { gravar(chaveEdicao(id), null); }

/** Respostas guardadas do primeiro acesso, se existirem (a falta delas não bloqueia nada). */
export function respostasGuardadas(state: StateV3): OnboardingAnswers | null {
 const o = state.settings.onboarding as { answers?: unknown } | undefined;
 return o && o.answers ? answersFromStored(o) : null;
}

export function perfilDe(state: StateV3): Pick<ManualDraft, 'experience' | 'duration' | 'place'> {
 const a = respostasGuardadas(state) ?? defaultAnswers();
 return { experience: a.experience, duration: a.duration, place: a.place };
}

/** Catálogo das telas: o plano salvo primeiro (a ordem é a da Biblioteca), depois as divisões e os exercícios criados. */
export function catalogoDe(state: StateV3, extra?: Record<string, Exercise>): ExerciseCatalog {
 const base = state.catalog.plan.ex;
 return { ...base, ...Object.fromEntries(Object.entries(catalogoDivisoes()).filter(([id]) => !Object.hasOwn(base, id))), ...(extra ?? {}) };
}

/** Há esporte ou atividade fixa na semana (para a nota da Semana)? */
export function temAtividade(state: StateV3): boolean {
 const a = respostasGuardadas(state);
 if (a?.activities?.length) return true;
 return state.settings.sched.some(d => d.k !== 'gym' && d.k !== 'rest');
}

// ---------- as 6 divisões do dono (JSON carregado por import()) ----------
let divisoes: DivisoesJson | null = null;
let carregando: Promise<DivisoesJson> | null = null;
export function carregarDivisoes(): Promise<DivisoesJson> {
 if (divisoes) return Promise.resolve(divisoes);
 carregando ??= import('../../../data/divisoes-padrao.json').then(m => (divisoes = (m.default ?? m) as unknown as DivisoesJson));
 return carregando;
}
export function useDivisoes(): DivisoesJson | null {
 const [d, setD] = useState<DivisoesJson | null>(divisoes);
 useEffect(() => { let vivo = true; if (!d) void carregarDivisoes().then(x => { if (vivo) setD(x); }); return () => { vivo = false; }; }, [d]);
 return d;
}

// ---------- volta da Biblioteca ----------
// A Biblioteca é uma rota. Aberta pelo Montar ou pelo Editar, "Fechar" e "Adicionar" voltam pelo histórico (sem
// duplicar a tela anterior). Aberta direto (recarregada), troca a rota pela tela de origem.
const CHAVE_VOLTA = storageKey('v2-volta');
export function marcarVolta(href: string) { try { sessionStorage.setItem(CHAVE_VOLTA, href); } catch { /* sem sessionStorage */ } }
export function voltarPara(href: string) {
 let veio: string | null = null;
 try { veio = sessionStorage.getItem(CHAVE_VOLTA); sessionStorage.removeItem(CHAVE_VOLTA); } catch { /* idem */ }
 if (veio === href && window.history.length > 1) window.history.back();
 else window.location.replace(href);
}
