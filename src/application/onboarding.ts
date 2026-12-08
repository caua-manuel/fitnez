import seedPlan from '../../data/plan.json';
import seedDiet from '../../data/diet.json';
import { freeKey, undoRecordOf } from './onboardingUndo';
export { canUndoOnboarding, undoOnboarding, undoOnboardingInState } from './onboardingUndo';
export type { OnboardingUndoRecord } from './onboardingUndo';
import type { Exercise, Payload, Repository, StateV3 } from './repository';
import { RepositoryError } from './repository';
import type { DayIso } from '../domain/calendar';
import { gravarInicio } from '../domain/planStart';
import { isExampleTarget, restoreDefaultVersion, withDietTargetsVersion } from '../domain/dietTargets';
import { buildOnboardingPreview, mergeGeneratedPlan, storedAnswersOf, validateOnboardingAnswers } from '../domain/onboarding';
import type { OnboardingPreview, OnboardingSetting } from '../domain/onboarding';

// Aplicar e desfazer o assistente de início (ADR 008). Uma única gravação (`repository.save`, uma transação do
// IndexedDB) troca plano, rotina, data de início, RIR, metas (nova versão a partir de hoje), perfil físico e marcações.
// O estado anterior desses campos vai para `recovery` para "Desfazer". Nunca toca em registros, notas e medidas.
// Privacidade: sexo e marcações do passo 0 não são gravados em lugar nenhum (só o resultado: as marcações abaixo).

const clone = <T>(v: T): T => structuredClone(v);
const civil = (v: unknown): v is DayIso => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;

/** Catálogo de exercícios do assistente: o de fábrica (data/plan.json), que inclui os exercícios para casa. */
export function assistantCatalog(): Record<string, Exercise> {
 return clone(seedPlan.plan.ex) as Record<string, Exercise>;
}

/** Prévia para a tela de revisão. `answers` pode vir direto do formulário (é validado). */
export function previewOnboarding(answers: unknown): { ok: true; preview: OnboardingPreview } | { ok: false; errors: Record<string, string> } {
 const r = validateOnboardingAnswers(answers);
 if (!r.ok) return r;
 return { ok: true, preview: buildOnboardingPreview(r.value, assistantCatalog()) };
}

/** O `catalog.diet` atual veio do cardápio gerado (alguma opção tem `foods`)? */
export function hasGeneratedDiet(s: StateV3): boolean {
 return Object.values(s.catalog.diet as Record<string, unknown>).some(l => Array.isArray(l) && l.some(o => Array.isArray((o as { foods?: unknown } | null)?.foods)));
}

/** Refeições que valeriam sem o cardápio gerado: as guardadas no desfazer do cardápio; sem esse registro, as de fábrica. */
function dietWithoutGenerated(s: StateV3): StateV3['catalog']['diet'] {
 const key = s.settings.onboarding?.dietUndoKey;
 const rec = key ? s.recovery[key] as Payload | undefined : undefined;
 if (rec?.kind === 'diet-undo' && rec.diet && typeof rec.diet === 'object') return clone(rec.diet) as StateV3['catalog']['diet'];
 return clone(seedDiet) as StateV3['catalog']['diet'];
}

/** `clearanceConfirmed`: a pessoa marcou "Meu médico me liberou para fazer musculação." (obrigatório com `requiresClearance`; nunca é gravado). */
export interface ApplyOnboardingOptions { start: DayIso; today: DayIso; now: number; clearanceConfirmed?: boolean }

/**
 * Função pura: estado novo com o plano do assistente aplicado. Use `applyOnboarding` para gravar.
 * Metas: com cálculo, nova versão a partir de `today`; sem cálculo por segurança, volta à meta de exemplo
 * (se havia meta própria); sem dados físicos, as metas atuais ficam como estão.
 */
export function applyOnboardingToState(state: StateV3, preview: OnboardingPreview, opts: ApplyOnboardingOptions): StateV3 {
 if (!civil(opts.start)) throw new RepositoryError('validation', 'Escolha uma data de início válida.');
 if (!civil(opts.today)) throw new RepositoryError('validation', 'Data de hoje inválida.');
 const checked = validateOnboardingAnswers(preview.answers);
 if (!checked.ok) throw new RepositoryError('validation', `Respostas do assistente inválidas. ${Object.values(checked.errors)[0]}`);
 // Refaz a prévia a partir das respostas: o que é gravado nunca diverge das regras.
 const fresh = buildOnboardingPreview(checked.value, assistantCatalog());
 // Gestação e menos de 14 anos: sem plano (ADR 012). Condição de saúde e amamentação: só com a liberação médica marcada.
 if (fresh.blocked || !fresh.generated) throw new RepositoryError('validation', 'O app não monta um plano para esta situação.');
 if (fresh.requiresClearance && opts.clearanceConfirmed !== true) throw new RepositoryError('validation', 'Marque a liberação do seu médico antes de começar o plano.');
 const generated = fresh.generated;
 const next = clone(state);
 const undoKey = freeKey(next, 'onboarding-undo', opts.now);
 const undoRec = undoRecordOf(state, 'onboarding-undo', opts.now);
 // ADR 013: refazer o plano tira o cardápio gerado antes; se o novo uso tiver cardápio, applyGeneratedDiet grava em seguida.
 const dropDiet = hasGeneratedDiet(state);
 if (dropDiet) undoRec.diet = clone(state.catalog.diet) as Payload;
 next.recovery = { ...next.recovery, [undoKey]: undoRec };

 next.catalog = { ...next.catalog, plan: mergeGeneratedPlan(next.catalog.plan, generated.plan), ...(dropDiet ? { diet: dietWithoutGenerated(state) } : {}), revision: (next.catalog.revision ?? 0) + 1 };
 next.settings.sched = clone(generated.sched);
 gravarInicio(next.settings, opts.start, opts.today); // T5.5: na semana de hoje, o plano começa hoje (firstDay)
 if (fresh.diet.kind === 'targets') next.settings.dietTargets = withDietTargetsVersion(next.settings.dietTargets, opts.today, fresh.diet.targets);
 else if (fresh.diet.reason === 'seguranca' && !isExampleTarget(next.settings)) next.settings.dietTargets = restoreDefaultVersion(next.settings.dietTargets, opts.today);

 const b = checked.value.body;
 if (b && (b.age !== undefined || b.heightCm !== undefined || b.weightKg !== undefined)) {
  const p = { name: '', goal: '', ...(next.settings.profile ?? {}) };
  if (b.age !== undefined) p.age = b.age;
  if (b.heightCm !== undefined) p.heightCm = b.heightCm;
  if (b.weightKg !== undefined) p.weightKg = b.weightKg;
  next.settings.profile = p; // sexo e rotina fora do treino não entram no perfil
 }
 const onboarding: OnboardingSetting = { v: 1, appliedOn: opts.today, answers: storedAnswersOf(checked.value), dietTargetsDisabled: fresh.flags.dietTargetsDisabled, hideDietNumbers: fresh.flags.hideDietNumbers, undoKey };
 next.settings.onboarding = onboarding;
 return next;
}

/** Grava o plano do assistente numa única transação. Conflito se os dados mudaram desde `expectedRevision`. */
export async function applyOnboarding(repo: Repository, input: { preview: OnboardingPreview; start: DayIso; today: DayIso; expectedRevision: number; now?: number; clearanceConfirmed?: boolean }): Promise<StateV3> {
 const current = await repo.read();
 if (current.revision !== input.expectedRevision) throw new RepositoryError('conflict', 'Os dados mudaram em outra aba. Recarregue antes de tentar novamente.');
 const next = applyOnboardingToState(current, input.preview, { start: input.start, today: input.today, now: input.now ?? Date.now(), clearanceConfirmed: input.clearanceConfirmed });
 return repo.save({ state: next, expectedRevision: input.expectedRevision });
}
