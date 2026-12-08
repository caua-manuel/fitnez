import { useSyncExternalStore } from 'react';

/** Assistente de início (ADR 008): aberto na primeira abertura ou em Perfil > "Refazer meu plano". */
export type AssistantMode = 'primeira' | 'refazer';
let mode: AssistantMode | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Quantas perguntas o primeiro acesso faz (T3: as 8 telas de src/features/v2/primeiro-acesso). Fica aqui para o Início não carregar o assistente. */
export const ASSISTANT_QUESTIONS = 8;

export function openAssistant(m: AssistantMode) { mode = m; emit(); }
export function closeAssistant() { if (mode) { mode = null; emit(); } }
export function useAssistantMode(): AssistantMode | null { return useSyncExternalStore(subscribe, () => mode, () => null); }
