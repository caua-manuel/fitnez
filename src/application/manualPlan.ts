import { RepositoryError, type Payload, type Repository, type StateV3 } from './repository';
import { freeKey, undoRecordOf } from './onboardingUndo';
import { RIR_BEGINNER, type DayIso } from '../domain/calendar';
import { withDietTargetsVersion } from '../domain/dietTargets';
import { gravarInicio } from '../domain/planStart';
import { manualPlanForMerge, manualSchedule, validateManualDraft, type ManualDraft } from '../domain/manualPlan';
import { manualExerciseAllowed, manualSafety } from '../domain/manualSafety';
import { fixedWeek, isMinor, isOlder, mergeGeneratedPlan, RIR_CONSERVADOR, storedAnswersOf, validateOnboardingAnswers } from '../domain/onboarding';
import { catalogoDivisoes } from '../domain/divisoes';
import { listWorkouts } from '../domain/workoutRecord';

interface ManualOptions {
 answers: unknown;
 today: DayIso;
 now: number;
 clearanceConfirmed?: boolean;
 dietRequested: boolean;
 /** Primeiro acesso v2 (T3, ADR 023): data de início, atividades fixas na semana e respostas guardadas inteiras. */
 primeiroAcesso?: { start: DayIso };
}

function usedIds(state: StateV3) {
 const sessions = new Set<string>();
 const exercises = new Set<string>();
 const historicalSessions = new Set<string>();
 const addPlan = (plan: Payload | undefined) => {
  Object.keys(plan?.sess ?? {}).forEach(id => sessions.add(id));
  Object.keys(plan?.ex ?? {}).forEach(id => exercises.add(id));
 };
 addPlan(state.catalog.plan);
 for (const previous of [...Object.values(state.recovery), ...Object.values(state.snapshots)]) {
  addPlan(previous.plan ?? previous.catalog?.plan ?? previous.state?.catalog?.plan);
 }
 Object.keys(state.settings.exerciseNotes ?? {}).forEach(id => exercises.add(id));
 for (const day of state.settings.sched) if (typeof day.s === 'string') sessions.add(day.s);
 for (const day of Object.values(state.history.days)) {
  if (day.over) historicalSessions.add(day.over);
  for (const workout of listWorkouts(day)) historicalSessions.add(workout.sessionId);
  Object.keys(day.log ?? {}).forEach(id => exercises.add(id));
  Object.keys(day.swaps ?? {}).forEach(id => exercises.add(id));
  for (const id of Object.values(day.swaps ?? {})) if (typeof id === 'string') exercises.add(id);
 }
 historicalSessions.forEach(id => sessions.add(id));
 return { sessions, exercises, historicalSessions };
}

export function applyManualPlanToState(state: StateV3, draft: ManualDraft, options: ManualOptions): StateV3 {
 const date = new Date(`${options.today}T12:00:00Z`);
 if (!/^\d{4}-\d{2}-\d{2}$/.test(options.today) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== options.today)
  throw new RepositoryError('validation', 'Data de hoje inválida.');
 const checked = validateOnboardingAnswers(options.answers);
 if (!checked.ok) throw new RepositoryError('validation', Object.values(checked.errors)[0]);
 const answers = checked.value;
 const safety = manualSafety(answers);
 if (safety.blocked) throw new RepositoryError('validation', 'O app não monta um plano para esta situação.');
 if (safety.requiresClearance && options.clearanceConfirmed !== true)
  throw new RepositoryError('validation', 'Marque a liberação do seu médico antes de começar o plano.');
 // Redesenho v2: com a semana escolhida (draft.week), os números vêm prontos; o teto de dias de segurança vale para os dias de treino.
 const v2 = Array.isArray(draft.week) && draft.week.length === 7;
 if (v2) {
  const trainingDays = draft.week!.filter(i => i !== null).length;
  if (trainingDays < 1) throw new RepositoryError('validation', 'Escolha ao menos um dia de treino.');
  if (trainingDays > safety.maxDays) throw new RepositoryError('validation', `Escolha até ${safety.maxDays} dias de treino por semana.`);
  if (draft.week!.some(i => i !== null && !draft.days[i])) throw new RepositoryError('validation', 'Confira os dias do plano.');
 } else if (draft.experience !== safety.experience || draft.duration !== answers.duration || draft.place !== answers.place
  || draft.days.length !== answers.daysPerWeek || draft.days.length > safety.maxDays || !safety.durations.includes(draft.duration))
  throw new RepositoryError('validation', 'Confira o nível, o tempo e os dias do plano.');

 const next = structuredClone(state);
 const previous = next.catalog.plan;
 const source = v2 ? { ...catalogoDivisoes(), ...previous.ex, ...(draft.custom ?? {}) } : previous.ex;
 const available = Object.fromEntries(Object.entries(source).filter(([id]) => manualExerciseAllowed(id, answers)));
 const errors = validateManualDraft(draft, available);
 const error = [errors.days, ...errors.names, ...errors.exercises].find(Boolean);
 if (error) throw new RepositoryError('validation', error);
 const ids = usedIds(state);
 const generated = manualPlanForMerge(draft, available, ids);
 if (safety.requiresClearance || isOlder(answers)) generated.rir = [...RIR_CONSERVADOR];
 else if (safety.experience !== 'intermediario') generated.rir = [...RIR_BEGINNER];
 // Segurança acima do RIR do exercício: perfis com plano leve usam o RIR do plano.
 if (safety.requiresClearance || isOlder(answers) || isMinor(answers)) for (const ex of Object.values(generated.ex)) delete ex.rir;

 const plan = mergeGeneratedPlan(previous, generated);
 // Os treinos com registros seguem disponíveis pelo ID antigo, fora da lista do plano novo.
 for (const id of ids.historicalSessions) if (Object.hasOwn(previous.sess, id)) plan.sess[id] = previous.sess[id];
 next.catalog = { ...next.catalog, plan, revision: next.catalog.revision + 1 };
 next.settings.sched = manualSchedule(draft, generated.order);
 if (options.primeiroAcesso) {
  const fixed = fixedWeek(answers);
  next.settings.sched = next.settings.sched.map((d, i) => (d.k === 'rest' && fixed[i] ? { ...fixed[i] } : d));
  gravarInicio(next.settings, options.primeiroAcesso.start, options.today); // T5.5: firstDay = hoje na semana de hoje
  // Idade, altura e peso vão para o perfil, como no applyOnboarding (sexo e rotina não entram).
  const b = answers.body;
  if (b && (b.age !== undefined || b.heightCm !== undefined || b.weightKg !== undefined)) {
   const p = { name: '', goal: '', ...(next.settings.profile ?? {}) };
   if (b.age !== undefined) p.age = b.age;
   if (b.heightCm !== undefined) p.heightCm = b.heightCm;
   if (b.weightKg !== undefined) p.weightKg = b.weightKg;
   next.settings.profile = p;
  }
 }
 next.settings.startConfirmed = true;
 if (options.dietRequested && safety.diet?.kind === 'targets') {
  next.settings.dietTargets = withDietTargetsVersion(next.settings.dietTargets, options.today, safety.diet.targets);
 }

 const undoKey = freeKey(next, 'onboarding-undo', options.now);
 next.recovery[undoKey] = undoRecordOf(state, 'onboarding-undo', options.now);
 // Redesenho v2: as respostas guardadas do primeiro acesso continuam as mesmas (a folha de segurança não é guardada).
 const stored = options.primeiroAcesso ? storedAnswersOf(answers)
  : v2 && state.settings.onboarding?.answers ? structuredClone(state.settings.onboarding.answers)
  : storedAnswersOf({ ...answers, experience: safety.experience, activities: [], food: state.settings.onboarding?.answers.food });
 next.settings.onboarding = {
  v: 1, appliedOn: options.today, answers: stored, undoKey,
  dietTargetsDisabled: safety.dietTargetsDisabled, hideDietNumbers: safety.hideDietNumbers,
 };
 return next;
}

export async function applyManualPlan(repo: Repository, input: Omit<ManualOptions, 'now'> & {
 draft: ManualDraft; expectedRevision: number; now?: number;
}): Promise<StateV3> {
 const state = await repo.read();
 if (state.revision !== input.expectedRevision)
  throw new RepositoryError('conflict', 'Os dados mudaram em outra aba. Recarregue antes de tentar novamente.');
 const next = applyManualPlanToState(state, input.draft, { ...input, now: input.now ?? Date.now() });
 return repo.save({ state: next, expectedRevision: input.expectedRevision });
}
