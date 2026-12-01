import { exerciseSourceId } from './exerciseImages';
import { PAIN_AVOID } from './painRules';
import { DEFAULT_EQUIPMENT, usable } from './planEngine';
import {
 ASSISTANT_EXERCISE_IDS, DAYS_OPTIONS, DURATIONS, TRANSTORNO_MAX_DAYS, WARNING_ORDER,
 buildDietTargetsFromAnswers, effectiveExperience, isConservative, isMinor, isOlder, planBlockedReason, safetyFlagsOf,
} from './onboarding';
import type { OnboardingAnswers } from './onboarding';

export function manualSafety(answers: OnboardingAnswers) {
 const blocked = planBlockedReason(answers);
 const flags = safetyFlagsOf(answers);
 const experience = effectiveExperience(answers);
 const hideDietNumbers = flags.includes('transtorno');
 const diet = blocked ? null : buildDietTargetsFromAnswers(answers);
 const old = isOlder(answers);
 const warnings = blocked ? [] : WARNING_ORDER.filter(w =>
  (w === 'idade60' && old) || (w !== 'sem-dados' && diet?.warnings.includes(w)));

 return {
  blocked, experience, warnings, hideDietNumbers, diet,
  requiresClearance: !blocked && isConservative(answers),
  dietTargetsDisabled: diet?.kind === 'none' && diet.reason === 'seguranca',
  maxDays: hideDietNumbers ? TRANSTORNO_MAX_DAYS : DAYS_OPTIONS[DAYS_OPTIONS.length - 1],
  durations: DURATIONS.filter(d => d !== 'longo' || (!hideDietNumbers && experience !== 'nunca')),
 };
}

/** Para perfis com começo leve, o catálogo do assistente é a referência conhecida. */
export function manualExerciseAllowed(id: string, answers: OnboardingAnswers): boolean {
 if (planBlockedReason(answers)) return false;
 const older = isOlder(answers);
 const conservative = isConservative(answers);
 if (!older && !conservative && !isMinor(answers)) return true;
 const equipment = answers.equipment ?? DEFAULT_EQUIPMENT[answers.place];
 const avoid = (answers.pains ?? []).flatMap(region => PAIN_AVOID[region]);
 const source = exerciseSourceId(id);
 return ASSISTANT_EXERCISE_IDS.includes(source) && usable(source, {
  place: answers.place, exp: effectiveExperience(answers), older, conservative,
  equipment: new Set(equipment), avoid: new Set(avoid),
 });
}
