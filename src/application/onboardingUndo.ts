import type { Payload, Repository, StateV3 } from './repository';
import { RepositoryError } from './repository';
import type { DayIso } from '../domain/calendar';
import type { OnboardingSetting } from '../domain/onboardingAnswers';

const clone = <T>(value: T): T => structuredClone(value);

/** O que fica guardado em `recovery` para desfazer. Campos ausentes antes = `null`. */
export interface OnboardingUndoRecord {
 kind: 'onboarding-undo';
 createdAt: number;
 plan: Payload; sched: Payload[]; start: DayIso; startConfirmed: boolean | null;
 dietTargets: Payload | null; profile: Payload | null; onboarding: Payload | null;
 /** Só quando aplicar o assistente removeu um cardápio gerado (ADR 013): o `catalog.diet` de antes. */
 diet?: Payload;
}

export function undoRecordOf(s: StateV3, kind: 'onboarding-undo' | 'before-onboarding-undo', time: number): Payload {
 const st = s.settings;
 return { kind, createdAt: time, plan: clone(s.catalog.plan), sched: clone(st.sched), start: st.start, startConfirmed: typeof st.startConfirmed === 'boolean' ? st.startConfirmed : null, dietTargets: st.dietTargets === undefined ? null : clone(st.dietTargets), profile: st.profile === undefined ? null : clone(st.profile), onboarding: st.onboarding === undefined ? null : clone(st.onboarding) };
}
export function freeKey(s: StateV3, prefix: string, time: number): string {
 let id = `${prefix}:${time}`;
 for (let n = 2; s.recovery[id] !== undefined; n++) id = `${prefix}:${time}:${n}`;
 return id;
}

/** Há plano anterior guardado para "Desfazer" / "Voltar ao plano anterior"? */
export function canUndoOnboarding(state: StateV3): boolean {
 const key = state.settings.onboarding?.undoKey;
 return typeof key === 'string' && (state.recovery[key] as Payload | undefined)?.kind === 'onboarding-undo';
}

/** Função pura: devolve plano, rotina, início, metas, perfil e marcações ao que eram antes de aplicar. */
export function undoOnboardingInState(state: StateV3, now: number): StateV3 {
 if (!canUndoOnboarding(state)) throw new RepositoryError('validation', 'Não há plano anterior para voltar.');
 const rec = state.recovery[state.settings.onboarding!.undoKey!] as unknown as OnboardingUndoRecord;
 const next = clone(state);
 next.recovery = { ...next.recovery, [freeKey(next, 'before-onboarding-undo', now)]: undoRecordOf(state, 'before-onboarding-undo', now) };
 next.catalog = { ...next.catalog, plan: clone(rec.plan) as StateV3['catalog']['plan'], ...(rec.diet !== undefined ? { diet: clone(rec.diet) as StateV3['catalog']['diet'] } : {}), revision: (next.catalog.revision ?? 0) + 1 };
 next.settings.sched = clone(rec.sched);
 next.settings.start = rec.start;
 if (rec.startConfirmed === null) delete next.settings.startConfirmed; else next.settings.startConfirmed = rec.startConfirmed;
 if (rec.dietTargets === null) delete next.settings.dietTargets; else next.settings.dietTargets = clone(rec.dietTargets) as StateV3['settings']['dietTargets'];
 if (rec.profile === null) delete next.settings.profile; else next.settings.profile = clone(rec.profile) as StateV3['settings']['profile'];
 if (rec.onboarding === null) delete next.settings.onboarding;
 else { const o = clone(rec.onboarding) as OnboardingSetting; delete o.undoKey; next.settings.onboarding = o; } // 1 nível
 return next;
}

/** Desfaz o último uso do assistente numa única transação. */
export async function undoOnboarding(repo: Repository, input: { expectedRevision: number; now?: number }): Promise<StateV3> {
 const current = await repo.read();
 if (current.revision !== input.expectedRevision) throw new RepositoryError('conflict', 'Os dados mudaram em outra aba. Recarregue antes de tentar novamente.');
 return repo.save({ state: undoOnboardingInState(current, input.now ?? Date.now()), expectedRevision: input.expectedRevision });
}
